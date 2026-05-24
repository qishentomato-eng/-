import React, { useState, useRef } from "react";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { motion, AnimatePresence } from "motion/react";
import { Plus, UserPlus, ZoomIn, ZoomOut, Maximize, X, Save, Trash2, Tag, Layers, ShieldAlert } from "lucide-react";
import { FamilyNode } from "../types";
import { cn } from "../lib/utils";

export default function FamilyTree() {
  const [nodes, setNodes] = useState<FamilyNode[]>([
    { id: "1", name: "本人", relation: "Me", x: 2400, y: 2500, note: "熬夜冠军", generation: 0, parents: ["2", "3"] },
    { id: "2", name: "老爸", relation: "父", x: 2300, y: 2250, note: "酒量两斤", generation: -1 },
    { id: "3", name: "老妈", relation: "母", x: 2500, y: 2250, note: "广场舞领队", generation: -1 },
  ]);

  const [editingNode, setEditingNode] = useState<FamilyNode | null>(null);
  
  // Custom Confirm Dialog State
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
    isAlert?: boolean;
  } | null>(null);

  const [formData, setFormData] = useState({ 
    name: "", 
    relation: "", 
    note: "", 
    generation: 0,
    parentsStr: "" // Comma separated IDs
  });

  // Custom connection type definition
  interface CustomConnection {
    id: string;
    fromId: string;
    toId: string;
    isDashed: boolean;
    customLabel?: string;
  }

  // Custom connections persistent storage
  const [customConnections, setCustomConnections] = useState<CustomConnection[]>(() => {
    const saved = localStorage.getItem("wiki_custom_connections");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse custom connections", e);
      }
    }
    return [];
  });

  const [isConnModalOpen, setIsConnModalOpen] = useState(false);
  const [editingConnection, setEditingConnection] = useState<CustomConnection | null>(null);
  const [connFormData, setConnFormData] = useState({
    fromId: "",
    toId: "",
    isDashed: true,
    customLabel: ""
  });

  // Open add connection modal
  const openAddConnection = () => {
    setEditingConnection(null);
    setConnFormData({
      fromId: nodes[0]?.id || "",
      toId: nodes[1]?.id || "",
      isDashed: true,
      customLabel: ""
    });
    setIsConnModalOpen(true);
  };

  // Open edit connection modal
  const openEditConnection = (conn: CustomConnection) => {
    setEditingConnection(conn);
    setConnFormData({
      fromId: conn.fromId,
      toId: conn.toId,
      isDashed: conn.isDashed,
      customLabel: conn.customLabel || ""
    });
    setIsConnModalOpen(true);
  };

  // Save customized connection
  const handleSaveConnection = () => {
    if (connFormData.fromId === connFormData.toId) {
      alert("起点和终点不能是同一位亲戚！");
      return;
    }
    let updated: CustomConnection[];
    if (editingConnection) {
      updated = customConnections.map(c => 
        c.id === editingConnection.id ? { ...c, ...connFormData } : c
      );
    } else {
      const newConn: CustomConnection = {
        id: Math.random().toString(36).substr(2, 9),
        ...connFormData
      };
      updated = [...customConnections, newConn];
    }
    setCustomConnections(updated);
    localStorage.setItem("wiki_custom_connections", JSON.stringify(updated));
    setIsConnModalOpen(false);
  };

  // Delete customized connection
  const handleDeleteConnection = (id: string) => {
    setConfirmState({
      title: "删除自设连接线",
      message: "确定要删除这条自设连接线吗？",
      onConfirm: () => {
        const updated = customConnections.filter(c => c.id !== id);
        setCustomConnections(updated);
        localStorage.setItem("wiki_custom_connections", JSON.stringify(updated));
        setIsConnModalOpen(false);
      }
    });
  };

  // Auto calculate sibling relationships (nodes in the same generation, sorted left to right)
  const getSiblingConnections = () => {
    const genMap: { [key: number]: FamilyNode[] } = {};
    nodes.forEach(node => {
      const g = node.generation || 0;
      if (!genMap[g]) genMap[g] = [];
      genMap[g].push(node);
    });

    const list: { id: string; from: FamilyNode; to: FamilyNode }[] = [];
    Object.keys(genMap).forEach(gKey => {
      const genNodes = genMap[parseInt(gKey)];
      if (genNodes.length < 2) return;
      // Sort in relative coordinate space to connect neighbors
      const sorted = [...genNodes].sort((a, b) => a.x - b.x);
      for (let i = 0; i < sorted.length - 1; i++) {
        list.push({
          id: `sibling-${sorted[i].id}-${sorted[i+1].id}`,
          from: sorted[i],
          to: sorted[i+1]
        });
      }
    });
    return list;
  };

  const getSiblingConnectorPath = (from: FamilyNode, to: FamilyNode) => {
    const fx = from.x + 88;
    const fy = from.y + 110; // Vertical middle of card (estimated height 220px)
    const tx = to.x + 88;
    const ty = to.y + 110;
    return `M ${fx} ${fy} L ${tx} ${ty}`;
  };

  const getCustomConnectorPath = (fromId: string, toId: string) => {
    const fromNode = nodes.find(n => n.id === fromId);
    const toNode = nodes.find(n => n.id === toId);
    if (!fromNode || !toNode) return null;
    const fx = fromNode.x + 88;
    const fy = fromNode.y + 110;
    const tx = toNode.x + 88;
    const ty = toNode.y + 110;
    return `M ${fx} ${fy} L ${tx} ${ty}`;
  };

  // Perfect pointer dragging handler with canvas-scale support and isolation of other nodes
  const handlePointerDown = (e: React.PointerEvent, nodeId: string) => {
    if (isBatchMode) return;
    
    if (
      (e.target as HTMLElement).closest("button:not([data-node-id])") ||
      (e.target as HTMLElement).closest("input") ||
      (e.target as HTMLElement).closest("textarea") ||
      (e.target as HTMLElement).closest("select")
    ) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    const targetNode = nodes.find(n => n.id === nodeId);
    if (!targetNode) return;

    let scale = 1;
    const transformElem = document.querySelector(".react-transform-content") as HTMLElement;
    if (transformElem) {
      const transformStyles = window.getComputedStyle(transformElem).transform;
      if (transformStyles && transformStyles !== "none") {
        const matrix = new DOMMatrix(transformStyles);
        scale = matrix.a;
      }
    }

    const startX = e.clientX;
    const startY = e.clientY;
    const initialX = targetNode.x;
    const initialY = targetNode.y;
    let hasMoved = false;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      moveEvent.preventDefault();
      moveEvent.stopPropagation();
      const deltaX = (moveEvent.clientX - startX) / scale;
      const deltaY = (moveEvent.clientY - startY) / scale;
      if (Math.hypot(deltaX, deltaY) > 5) {
        hasMoved = true;
      }

      setNodes(prev => prev.map(node => 
        node.id === nodeId 
          ? { ...node, x: initialX + deltaX, y: initialY + deltaY }
          : node
      ));
    };

    const handlePointerUp = () => {
      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerup", handlePointerUp);

      if (!hasMoved) {
        const now = Date.now();
        const lastClick = lastClickRef.current;
        if (lastClick && lastClick.id === nodeId && (now - lastClick.time) < 300) {
          openEditModal(targetNode);
          lastClickRef.current = null;
        } else {
          setActiveNodeId(nodeId);
          lastClickRef.current = { id: nodeId, time: now };
        }
      }
    };

    document.addEventListener("pointermove", handlePointerMove, { passive: false });
    document.addEventListener("pointerup", handlePointerUp);
  };

  const openAddModal = () => {
    const newNode: FamilyNode = {
      id: Math.random().toString(36).substr(2, 9),
      name: "新成员",
      relation: "关系",
      x: 2450 + (Math.random() - 0.5) * 400,
      y: 2500,
      generation: 0
    };
    setEditingNode(newNode);
    setFormData({ 
      name: newNode.name, 
      relation: newNode.relation, 
      note: "", 
      generation: 0,
      parentsStr: ""
    });
  };

  const openEditModal = (node: FamilyNode) => {
    setEditingNode(node);
    setFormData({ 
      name: node.name, 
      relation: node.relation, 
      note: node.note || "", 
      generation: node.generation || 0,
      parentsStr: node.parents ? node.parents.join(", ") : ""
    });
  };

  const handleSave = () => {
    if (!editingNode) return;
    const parents = formData.parentsStr.split(",").map(s => s.trim()).filter(s => s !== "");
    
    const updatedNode: FamilyNode = { 
      ...editingNode, 
      ...formData, 
      parents,
      y: 2500 + formData.generation * -250 // Higher generation = higher Y
    };
    
    if (nodes.some(n => n.id === updatedNode.id)) {
      setNodes(nodes.map(n => n.id === updatedNode.id ? updatedNode : n));
    } else {
      setNodes([...nodes, updatedNode]);
    }
    setEditingNode(null);
  };

  const handleDelete = (id: string, e?: any) => {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    setConfirmState({
      title: "删除家庭成员",
      message: "确定要删除这位家庭成员吗？这会移除其在关系网中的所有连接。",
      onConfirm: () => {
        setNodes(nodes.filter(n => n.id !== id));
        setEditingNode(null);
      }
    });
  };

  const [isBatchMode, setIsBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [markedIds, setMarkedIds] = useState<string[]>([]);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const lastClickRef = useRef<{ id: string; time: number } | null>(null);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBatchDelete = () => {
    if (selectedIds.length === 0) {
      setConfirmState({
        title: "提示",
        message: "请先选择要删除的成员！",
        isAlert: true,
        onConfirm: () => {}
      });
      return;
    }
    setConfirmState({
      title: "批量删除成员",
      message: `确定要删除选中的 ${selectedIds.length} 位成员吗？该操作无法撤销。`,
      onConfirm: () => {
        setNodes(nodes.filter(n => !selectedIds.includes(n.id) && !selectedIds.includes(String(n.id))));
        setSelectedIds([]);
        setIsBatchMode(false);
      }
    });
  };

  const handleBatchMark = () => {
    const allMarked = selectedIds.every(id => markedIds.includes(id));
    if (allMarked) {
      setMarkedIds(markedIds.filter(id => !selectedIds.includes(id)));
    } else {
      setMarkedIds(Array.from(new Set([...markedIds, ...selectedIds])));
    }
    setSelectedIds([]);
    setIsBatchMode(false);
  };

  const getConnectorPath = (fromNode: FamilyNode, toNode: FamilyNode) => {
    const fx = fromNode.x + 88;
    const fy = fromNode.y;             // Top of child
    const tx = toNode.x + 88;
    const ty = toNode.y + 190;          // Bottom of parent
    
    // Orthogonal hereditary-style path
    const midY = (fy + ty) / 2;
    return `M ${fx} ${fy} L ${fx} ${midY} L ${tx} ${midY} L ${tx} ${ty}`;
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-cream scrollbar-hide select-none transition-colors duration-500">
      {/* Legend & Custom Connection Controls */}
      <div className="absolute top-32 left-6 z-20 flex flex-col gap-3 glass p-4 rounded-2xl border border-cinnabar/10 shadow-lg bg-white/80 pointer-events-auto w-64">
        <div className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">血脉图知</div>
        <div className="space-y-1.5 border-b border-neutral-100 pb-2.5">
          <div className="flex items-center gap-2 text-[11px] text-neutral-600">
            <span className="w-4 h-1 bg-black rounded" /> <span>直系血亲 (实线)</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-neutral-600">
            <span className="w-4 h-1 bg-yellow-400 rounded-sm border-t border-dashed border-amber-500" style={{ borderTopWidth: '3px' }} /> <span>同代旁系 (同代虚线)</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-neutral-600 pt-0.5">
            <div className="w-3 h-3 rounded-full bg-gold/50" /> <span>已标记成员</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">自设工具</div>
          <button 
            type="button"
            onClick={openAddConnection}
            className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-neutral-900 text-white rounded-xl text-xs font-bold hover:bg-cinnabar transition-colors cursor-pointer"
          >
            <Plus size={14} /> 添加自设连线
          </button>
          
          {customConnections.length > 0 && (
            <div className="max-h-24 overflow-y-auto pr-1 space-y-1 border-t border-neutral-100 pt-2">
              <div className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider mb-1">自定义连线 ➔</div>
              {customConnections.map(conn => {
                const f = nodes.find(n => n.id === conn.fromId)?.name || "?";
                const t = nodes.find(n => n.id === conn.toId)?.name || "?";
                return (
                  <div key={conn.id} className="flex items-center justify-between gap-1 p-1.5 bg-neutral-50 rounded-lg text-[10px] border border-neutral-100">
                    <span className="text-neutral-600 truncate max-w-[120px] font-semibold">{f} ➔ {t}</span>
                    <button 
                      type="button"
                      onClick={() => openEditConnection(conn)}
                      className="text-[9px] font-bold text-cinnabar hover:text-neutral-900 transition-colors"
                      title="编辑"
                    >
                      编辑
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <header className="absolute top-0 left-0 z-10 p-4 md:p-8 pointer-events-none w-full">
        <h2 className="text-3xl font-bold text-neutral-800 pointer-events-auto leading-tight">族谱图谱</h2>
        <p className="text-neutral-500 pointer-events-auto max-w-sm">可视化你的亲属脉络，按辈分自动分层，拖拽节点微调，动态连线生成。</p>
      </header>

      {/* Floating Action Buttons */}
      <div className="fixed right-6 bottom-32 z-50 flex flex-col gap-4">
        <motion.button 
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={openAddModal} 
          className="w-16 h-16 rounded-full bg-cinnabar text-white shadow-[0_20px_50px_rgba(178,34,34,0.3)] flex items-center justify-center transition-all border-4 border-white"
          title="新增亲戚档案"
        >
          <UserPlus size={28} strokeWidth={2.5} />
        </motion.button>
        
        <motion.button 
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            setIsBatchMode(!isBatchMode);
            setSelectedIds([]);
          }}
          className={cn(
            "w-16 h-16 rounded-full shadow-2xl flex items-center justify-center transition-all border-4 border-white",
            isBatchMode 
              ? "bg-neutral-900 text-white" 
              : "bg-white text-neutral-500 hover:text-neutral-900"
          )}
          title={isBatchMode ? "取消批量" : "开启批量操作"}
        >
          {isBatchMode ? <X size={28} /> : <Layers size={28} />} 
        </motion.button>
      </div>

      <div className="h-full w-full bg-[#fdfdfd] chinese-pattern">
        <TransformWrapper
          initialScale={1}
          minScale={0.1}
          maxScale={4}
          centerOnInit
          limitToBounds={true}
          centerZoomedOut={true}
          disabled={false}
          panning={{ disabled: false }}
          doubleClick={{ disabled: true }}
        >
          {({ zoomIn, zoomOut, resetTransform, zoomToElement }) => (
            <>
               <div className="absolute bottom-10 left-6 z-20 flex gap-2">
                <button onClick={() => zoomIn()} className="glass p-2 rounded-lg text-neutral-500 hover:text-cinnabar shadow-md transition-colors" title="放大"><ZoomIn size={18} /></button>
                <button onClick={() => zoomOut()} className="glass p-2 rounded-lg text-neutral-500 hover:text-cinnabar shadow-md transition-colors" title="缩小"><ZoomOut size={18} /></button>
                <button 
                  onClick={() => {
                    const meNode = document.querySelector('[data-node-id="1"]');
                    if (meNode) {
                      zoomToElement(meNode as HTMLElement, 1);
                    } else {
                      resetTransform();
                    }
                  }} 
                  className="glass p-2 rounded-lg text-neutral-500 hover:text-cinnabar shadow-md transition-colors"
                  title="居中本人"
                >
                  <Maximize size={18} />
                </button>
               </div>

              <TransformComponent 
                wrapperClass="!w-full !h-full" 
                contentClass="!w-[5000px] !h-[5000px] flex items-center justify-center"
              >
                <div className="relative w-full h-full" onClick={() => setActiveNodeId(null)}>
                  {/* Drawing connecting lines */}
                  <svg className="absolute inset-0 pointer-events-none overflow-visible">
                    <defs>
                      <marker id="arrow-black" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto">
                        <path d="M 0 0 L 10 5 L 0 10 z" fill="black" />
                      </marker>
                    </defs>
                    
                    {/* Render connections for all nodes */}
                    {nodes.map(node => 
                      node.parents?.map(parentId => {
                        const parent = nodes.find(n => n.id === parentId);
                        if (!parent) return null;
                        const path = getConnectorPath(node, parent);
                        return (
                          <g key={`${node.id}-${parentId}`} className="pointer-events-auto cursor-help opacity-60 hover:opacity-100 transition-all duration-500 group">
                            <path 
                              d={path} 
                              stroke="black" 
                              strokeWidth="4" 
                              fill="none" 
                              markerEnd="url(#arrow-black)"
                              className="drop-shadow-lg group-hover:stroke-black transition-all"
                            />
                            <path 
                              d={path} 
                              stroke="white" 
                              strokeWidth="1.5" 
                              fill="none" 
                              strokeDasharray="10, 15" 
                              className="animate-[dash_20s_linear_infinite] opacity-40"
                            />
                          </g>
                        );
                      })
                    )}

                    {/* Render Sibling (Same generation) dashed connections */}
                    {getSiblingConnections().map(sib => {
                      const path = getSiblingConnectorPath(sib.from, sib.to);
                      return (
                        <g key={sib.id} className="opacity-50 hover:opacity-90 transition-all duration-300">
                          <path 
                            d={path} 
                            stroke="#eab308" // Gold dashed line
                            strokeWidth="3.5" 
                            fill="none" 
                            strokeDasharray="6, 6" 
                          />
                        </g>
                      );
                    })}

                    {/* Render Custom connections with interactive midpoints */}
                    {customConnections.map(conn => {
                      const fromNode = nodes.find(n => n.id === conn.fromId);
                      const toNode = nodes.find(n => n.id === conn.toId);
                      if (!fromNode || !toNode) return null;
                      const path = getCustomConnectorPath(conn.fromId, conn.toId);
                      if (!path) return null;
                      
                      const midX = (fromNode.x + toNode.x) / 2 + 88;
                      const midY = (fromNode.y + toNode.y) / 2 + 110;
                      
                      return (
                        <g key={conn.id} className="pointer-events-auto group">
                          {/* Rich hover interaction area */}
                          <path 
                            d={path} 
                            stroke="transparent" 
                            strokeWidth="16" 
                            fill="none" 
                            className="cursor-pointer"
                            onClick={() => openEditConnection(conn)}
                          />
                          <path 
                            d={path} 
                            stroke={conn.isDashed ? "#ef4444" : "#b22222"} 
                            strokeWidth="3.5" 
                            fill="none" 
                            strokeDasharray={conn.isDashed ? "5, 5" : "none"}
                            className="cursor-pointer hover:stroke-amber-600 transition-all"
                            onClick={() => openEditConnection(conn)}
                          />
                          {/* Centered label with interactive handle */}
                          <foreignObject
                            x={midX - 55}
                            y={midY - 18}
                            width="110"
                            height="36"
                            className="overflow-visible pointer-events-none"
                          >
                            <div className="flex flex-col items-center justify-center h-full pointer-events-auto select-none">
                              <button 
                                type="button"
                                onClick={() => openEditConnection(conn)}
                                className="flex items-center gap-1.5 bg-white border-2 border-cinnabar/30 px-2.5 py-1 rounded-full shadow-lg hover:bg-neutral-900 hover:text-white hover:border-neutral-950 text-[10px] font-bold text-cinnabar font-serif transition-all transform hover:scale-110 active:scale-95 cursor-pointer whitespace-nowrap animate-fade-in"
                              >
                                {conn.customLabel ? conn.customLabel : "自定义"} ⚙️
                              </button>
                            </div>
                          </foreignObject>
                        </g>
                      );
                    })}
                  </svg>

                  {nodes.map((node) => (
                    <motion.div
                      key={node.id}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="absolute group z-10 cursor-grab active:cursor-grabbing select-none hover:z-20 animate-in fade-in"
                      style={{ left: node.x, top: node.y }}
                      onPointerDown={(e) => handlePointerDown(e, node.id)}
                    >
                      <div 
                        data-node-id={node.id}
                        onClick={(e) => {
                          if (isBatchMode) {
                            toggleSelect(node.id);
                          }
                        }}
                        className={cn(
                          "relative flex w-44 flex-col items-center justify-center rounded-[2rem] p-6 text-center border-2 border-cinnabar/10 hover:border-cinnabar transition-all shadow-2xl bg-white active:scale-95 group-hover:-translate-y-2 group-hover:shadow-cinnabar/20 cursor-pointer",
                          isBatchMode && selectedIds.includes(node.id) && "border-cinnabar bg-cinnabar/5 scale-105",
                          markedIds.includes(node.id) && !selectedIds.includes(node.id) && "ring-4 ring-gold/20",
                          activeNodeId === node.id && !isBatchMode && "border-cinnabar ring-4 ring-cinnabar/20 scale-105 shadow-cinnabar/10 shadow-3xl"
                        )}
                      >
                        {/* ID Debugging (Optional but helpful for parent linking) */}
                        <div className="absolute -top-6 left-0 text-[8px] text-neutral-300 font-mono">#{node.id}</div>

                        {/* Batch selection indicator */}
                        {isBatchMode && (
                          <div className={cn(
                            "absolute top-4 left-4 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                            selectedIds.includes(node.id) ? "bg-cinnabar border-cinnabar" : "bg-white border-neutral-200"
                          )}>
                            {selectedIds.includes(node.id) && <X size={14} className="text-white" />}
                          </div>
                        )}

                        {/* Marked indicator */}
                        {markedIds.includes(node.id) && (
                          <div className="absolute top-4 right-4 text-gold">
                            <ShieldAlert size={18} fill="currentColor" className="opacity-80" />
                          </div>
                        )}

                        {/* Decorative framing for node */}
                        <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-cinnabar/10 rounded-tl-3xl translate-x-3 translate-y-3" />
                        <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-cinnabar/10 rounded-br-3xl -translate-x-3 -translate-y-3" />
                        
                        <div className="mb-4 h-16 w-16 overflow-hidden rounded-full bg-cream border-2 border-cinnabar/10 flex items-center justify-center text-3xl shadow-inner group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">
                          {node.relation.includes('本人') ? '🧧' : node.generation < 0 ? '🍵' : '🎒'}
                        </div>
                        
                        <div className="font-serif text-lg font-black text-neutral-800 tracking-tight leading-tight">{node.name}</div>
                        <div className="mt-1 text-[11px] uppercase tracking-[0.2em] text-cinnabar font-black opacity-40">{node.relation || '成员'}</div>
                        <div className="text-[10px] text-neutral-400 font-bold mt-1">代级 {node.generation}</div>
                        
                        {node.note && (
                          <div className="mt-4 flex items-center gap-2 rounded-full bg-gold/5 px-4 py-1.5 text-[10px] text-gold font-bold border border-gold/20 shadow-sm">
                            <Tag size={12} className="opacity-70" /> {node.note}
                          </div>
                        )}

                        {!isBatchMode && activeNodeId === node.id && (
                          <div className="absolute -bottom-10 bg-neutral-900 border border-neutral-800 text-white text-[10px] px-3 py-1.5 rounded-xl font-bold whitespace-nowrap shadow-xl animate-bounce select-none pointer-events-none z-50">
                            💡 双击以编辑此成员
                          </div>
                        )}

                        {!isBatchMode && activeNodeId !== node.id && (
                          <div className="absolute -bottom-2 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all bg-cinnabar/90 backdrop-blur text-white text-[8px] px-2 py-0.5 rounded-full font-bold">
                            点击选中 / 双击编辑
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </TransformComponent>

              {/* Batch Mode UI */}
              <AnimatePresence>
                {isBatchMode && (
                  <motion.div 
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 100, opacity: 0 }}
                    className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40 bg-neutral-900 text-white px-8 py-4 rounded-3xl shadow-2xl flex items-center gap-8 border border-white/10 backdrop-blur-xl"
                  >
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-widest font-black text-white/40">已选中</span>
                      <span className="text-xl font-serif font-black">{selectedIds.length} 位成员</span>
                    </div>
                    
                    <div className="h-8 w-px bg-white/10" />

                    <div className="flex items-center gap-4">
                      <button 
                        disabled={selectedIds.length === 0}
                        onClick={handleBatchMark}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-white/10 transition-colors disabled:opacity-20"
                      >
                        <ShieldAlert size={18} />
                        <span className="text-sm font-bold">批量标记</span>
                      </button>
                      <button 
                        disabled={selectedIds.length === 0}
                        onClick={handleBatchDelete}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-red-500/20 text-red-400 transition-colors disabled:opacity-20"
                      >
                        <Trash2 size={18} />
                        <span className="text-sm font-bold">批量删除</span>
                      </button>
                      <button 
                        onClick={() => { setIsBatchMode(false); setSelectedIds([]); }}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-white/10 transition-colors"
                      >
                        <X size={18} />
                        <span className="text-sm font-bold">取消</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </TransformWrapper>
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editingNode && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 pt-16 md:pt-24 pb-28 md:pb-8">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setEditingNode(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative glass w-full max-w-sm rounded-[2.5rem] p-8 md:p-10 bg-white/95 shadow-3xl overflow-y-auto max-h-[calc(100vh-10rem)] border-2 border-cinnabar/10 scrollbar-hide flex flex-col"
            >
              <div className="absolute top-0 right-0 p-4">
                <button onClick={() => setEditingNode(null)} className="text-neutral-400 hover:text-neutral-600 transition-colors">
                  <X size={24} />
                </button>
              </div>

              <h3 className="font-serif text-2xl font-bold text-neutral-800 mb-6 flex items-center gap-2">
                <div className="h-8 w-1 bg-cinnabar" />
                族谱成员设置
              </h3>

              <div className="space-y-4 flex-1 overflow-y-auto pr-1">
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-[10px] uppercase tracking-widest text-neutral-400 font-bold mb-1">姓名 / 昵称</label>
                    <input 
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      placeholder="如：大伯母"
                      className="w-full glass bg-white/50 px-4 py-3 rounded-xl outline-none focus:ring-2 ring-cinnabar/20"
                    />
                  </div>
                  <div className="w-1/3">
                    <label className="block text-[10px] uppercase tracking-widest text-neutral-400 font-bold mb-1">代级</label>
                    <input 
                      type="number"
                      value={formData.generation}
                      onChange={(e) => setFormData({...formData, generation: parseInt(e.target.value) || 0})}
                      className="w-full glass bg-white/50 px-4 py-3 rounded-xl outline-none focus:ring-2 ring-cinnabar/20"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-neutral-400 font-bold mb-1">关系描述</label>
                  <input 
                    value={formData.relation}
                    onChange={(e) => setFormData({...formData, relation: e.target.value})}
                    placeholder="如：父、叔父、外祖母"
                    className="w-full glass bg-white/50 px-4 py-3 rounded-xl outline-none focus:ring-2 ring-cinnabar/20"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-neutral-400 font-bold mb-1">父母 ID (英文逗号分隔)</label>
                  <input 
                    value={formData.parentsStr}
                    onChange={(e) => setFormData({...formData, parentsStr: e.target.value})}
                    placeholder="如：1, 2"
                    className="w-full glass bg-white/50 px-4 py-3 rounded-xl outline-none focus:ring-2 ring-cinnabar/20 font-mono text-xs"
                  />
                  <p className="text-[10px] text-neutral-400 mt-1 italic">提示：每个卡片左上角有对应的 ID</p>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-neutral-400 font-bold mb-1">战力评分 / 家常备注</label>
                  <textarea 
                    value={formData.note}
                    onChange={(e) => setFormData({...formData, note: e.target.value})}
                    placeholder="如：催婚重灾区，战力 99+"
                    rows={2}
                    className="w-full glass bg-white/50 px-4 py-3 rounded-xl outline-none focus:ring-2 ring-cinnabar/20 resize-none text-sm"
                  />
                </div>
              </div>

              <div className="mt-8 flex gap-3">
                <button 
                  onClick={handleSave}
                  className="flex-1 bg-cinnabar text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-cinnabar/90 transition-colors shadow-lg active:scale-95"
                >
                  <Save size={18} /> 确认并更新图谱
                </button>
                <button 
                  onClick={(e) => handleDelete(editingNode.id, e)}
                  className="glass flex items-center justify-center w-16 rounded-xl text-neutral-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                >
                  <Trash2 size={24} />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Connection Modal */}
      <AnimatePresence>
        {isConnModalOpen && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 pt-16 md:pt-24 pb-28 md:pb-8">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setIsConnModalOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative glass w-full max-w-sm rounded-[2.5rem] p-8 md:p-10 bg-white shadow-3xl border-2 border-cinnabar/10 overflow-y-auto max-h-[calc(100vh-10rem)] scrollbar-hide flex flex-col"
            >
              <div className="absolute top-0 right-0 p-4">
                <button onClick={() => setIsConnModalOpen(false)} className="text-neutral-400 hover:text-neutral-600 transition-colors cursor-pointer">
                  <X size={24} />
                </button>
              </div>

              <h3 className="font-serif text-2xl font-bold text-neutral-800 mb-6 flex items-center gap-2">
                <div className="h-8 w-1 bg-cinnabar" />
                {editingConnection ? "设置自设连线" : "新增自设连线"}
              </h3>

              <div className="space-y-4 flex-1">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-neutral-400 font-bold mb-1">起点人物</label>
                  <select
                    value={connFormData.fromId}
                    onChange={(e) => setConnFormData({ ...connFormData, fromId: e.target.value })}
                    className="w-full glass bg-neutral-50 border border-neutral-100 px-4 py-3 rounded-xl outline-none focus:ring-2 focus:ring-cinnabar/20 text-sm font-medium cursor-pointer"
                  >
                    {nodes.map(node => (
                      <option key={node.id} value={node.id}>{node.name} ({node.relation || "亲戚"})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-neutral-400 font-bold mb-1">终点人物</label>
                  <select
                    value={connFormData.toId}
                    onChange={(e) => setConnFormData({ ...connFormData, toId: e.target.value })}
                    className="w-full glass bg-neutral-50 border border-neutral-100 px-4 py-3 rounded-xl outline-none focus:ring-2 focus:ring-cinnabar/20 text-sm font-medium cursor-pointer"
                  >
                    {nodes.map(node => (
                      <option key={node.id} value={node.id}>{node.name} ({node.relation || "亲戚"})</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="dashed_conn"
                    checked={connFormData.isDashed}
                    onChange={(e) => setConnFormData({ ...connFormData, isDashed: e.target.checked })}
                    className="w-4 h-4 text-cinnabar rounded border-neutral-300 focus:ring-cinnabar cursor-pointer"
                  />
                  <label htmlFor="dashed_conn" className="text-xs text-neutral-600 font-bold tracking-wide select-none cursor-pointer">使用虚线标示 (非正式、旁脉或复杂关系)</label>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-neutral-400 font-bold mb-1">自定义连线标签 (选填)</label>
                  <input 
                    value={connFormData.customLabel}
                    onChange={(e) => setConnFormData({ ...connFormData, customLabel: e.target.value })}
                    placeholder="例如：师徒、对头、拜把子"
                    className="w-full glass bg-white/50 px-4 py-3 rounded-xl outline-none focus:ring-2 ring-cinnabar/20 text-sm font-medium"
                  />
                </div>
              </div>

              <div className="mt-8 flex gap-3">
                <button 
                  type="button"
                  onClick={handleSaveConnection}
                  className="flex-1 bg-cinnabar text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-cinnabar/90 transition-colors shadow-lg active:scale-95 cursor-pointer text-xs uppercase tracking-wider"
                >
                  <Save size={16} /> 确认保存连线
                </button>
                {editingConnection && (
                  <button 
                    type="button"
                    onClick={() => handleDeleteConnection(editingConnection.id)}
                    className="glass flex items-center justify-center w-16 rounded-xl text-neutral-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 size={22} />
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Confirm Dialog Modal */}
      <AnimatePresence>
        {confirmState && (
          <FamilyConfirmModal
            isOpen={!!confirmState}
            title={confirmState.title}
            message={confirmState.message}
            isAlert={confirmState.isAlert}
            onConfirm={() => {
              confirmState.onConfirm();
              setConfirmState(null);
            }}
            onClose={() => setConfirmState(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function FamilyConfirmModal({ isOpen, title, message, isAlert, onConfirm, onClose }: { isOpen: boolean; title: string; message: string; isAlert?: boolean; onConfirm: () => void; onClose: () => void }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-neutral-900/60 backdrop-blur-md"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-sm bg-white rounded-3xl p-6 text-center border border-neutral-100 z-50 shadow-2xl flex flex-col gap-4"
      >
        <div className="mx-auto bg-neutral-50 text-neutral-800 p-4 rounded-full w-14 h-14 flex items-center justify-center">
          <Trash2 size={24} className="text-cinnabar" />
        </div>
        <div>
          <h4 className="font-serif text-lg font-black text-neutral-800">{title}</h4>
          <p className="text-xs text-neutral-500 mt-2 font-medium leading-relaxed px-2">{message}</p>
        </div>
        <div className="flex gap-3 mt-2">
          {!isAlert && (
            <button
              onClick={onClose}
              className="flex-1 py-3 text-neutral-500 bg-neutral-100 hover:bg-neutral-200 text-xs font-bold rounded-2xl transition-all cursor-pointer"
            >
              取消
            </button>
          )}
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="flex-1 py-3 bg-cinnabar hover:bg-neutral-900 text-white text-xs font-bold rounded-2xl transition-all shadow-lg active:scale-95 cursor-pointer"
          >
            确认
          </button>
        </div>
      </motion.div>
    </div>
  );
}
