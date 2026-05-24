import { useState, useMemo, useEffect, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { RELATIVE_WIKI_DATA, KINSHIP_TABLES, CONFUSION_DATA } from "../constants";
import { Search, AlertCircle, ShieldAlert, BookOpen, Layers, Info, ArrowRightLeft, Edit3, Save, Plus, Trash2, X } from "lucide-react";
import { cn } from "../lib/utils";

export interface CustomContent {
  id: string;
  parentId?: string;
  type: "personality" | "comparison" | "confusion";
  content?: string;
  relation?: string;
  title?: string;
  spouse?: string;
  children?: string;
  heading?: string;
  desc?: string;
  example?: string;
}

export default function RelativeWiki() {
  const [searchTitle, setSearchTitle] = useState("");
  const [activeSection, setActiveSection] = useState<'cards' | 'tables' | 'confusion'>('cards');
  const [customNotes, setCustomNotes] = useState<Record<string, string>>({});
  const [relatives, setRelatives] = useState<any[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRelative, setEditingRelative] = useState<any | null>(null);
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [markedIds, setMarkedIds] = useState<string[]>([]);

  // Custom User Wiki Contents (Personality tips, Kinship rows, Confusion cards)
  const [customContents, setCustomContents] = useState<CustomContent[]>([]);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [customModalType, setCustomModalType] = useState<'personality' | 'comparison' | 'confusion'>('personality');
  const [editingCustomItem, setEditingCustomItem] = useState<CustomContent | null>(null);
  const [customModalParentId, setCustomModalParentId] = useState<string>("");

  // Custom Confirm Dialog State
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Sync with localStorage on mount
  useEffect(() => {
    const savedNotes = localStorage.getItem("relative_notes");
    if (savedNotes) {
      try { setCustomNotes(JSON.parse(savedNotes)); } catch (e) { console.error(e); }
    }

    const savedRelatives = localStorage.getItem("custom_relatives");
    if (savedRelatives) {
      try { setRelatives(JSON.parse(savedRelatives)); } catch (e) { console.error(e); }
    } else {
      setRelatives(RELATIVE_WIKI_DATA);
    }

    const savedMarks = localStorage.getItem("marked_relatives");
    if (savedMarks) {
      try { setMarkedIds(JSON.parse(savedMarks)); } catch (e) { console.error(e); }
    }

    const savedCustomContents = localStorage.getItem("wiki_custom_contents");
    if (savedCustomContents) {
      try { setCustomContents(JSON.parse(savedCustomContents)); } catch (e) { console.error(e); }
    }
  }, []);

  // Save relatives to localStorage
  const saveRelatives = (newList: any[]) => {
    setRelatives([...newList]);
    localStorage.setItem("custom_relatives", JSON.stringify(newList));
  };

  const saveCustomContents = (newList: CustomContent[]) => {
    setCustomContents([...newList]);
    localStorage.setItem("wiki_custom_contents", JSON.stringify(newList));
  };

  const handleAddCustomContent = (newContent: Omit<CustomContent, 'id'>) => {
    const item: CustomContent = {
      ...newContent,
      id: `custom-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`
    };
    saveCustomContents([...customContents, item]);
  };

  const handleEditCustomContent = (id: string, updatedData: Partial<CustomContent>) => {
    const newList = customContents.map(item => item.id === id ? { ...item, ...updatedData } : item);
    saveCustomContents(newList);
  };

  const handleDeleteCustomContent = (id: string, e?: any) => {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    setConfirmState({
      title: "删除自定义内容",
      message: "确定要删除此条自定义内容吗？",
      onConfirm: () => {
        const updatedContents = customContents.filter(item => String(item.id) !== String(id));
        saveCustomContents(updatedContents);
      }
    });
  };

  const handleOpenCustomModal = (type: 'personality' | 'comparison' | 'confusion', parentId?: string, item?: any) => {
    setCustomModalType(type);
    setCustomModalParentId(parentId || "");
    setEditingCustomItem(item || null);
    setIsCustomModalOpen(true);
  };

  const handleSaveCustomContent = (data: any) => {
    if (editingCustomItem) {
      handleEditCustomContent(editingCustomItem.id, data);
    } else {
      handleAddCustomContent({
        ...data,
        type: customModalType,
        parentId: customModalParentId || undefined
      });
    }
    setIsCustomModalOpen(false);
    setEditingCustomItem(null);
  };

  const handleToggleMark = (id: string) => {
    const newMarks = markedIds.includes(id) 
      ? markedIds.filter(i => i !== id) 
      : [...markedIds, id];
    setMarkedIds(newMarks);
    localStorage.setItem("marked_relatives", JSON.stringify(newMarks));
  };

  const handleBatchDelete = () => {
    if (selectedIds.length === 0) {
      setConfirmState({
        title: "提示",
        message: "请先选择要删除的卡片！",
        isAlert: true,
        onConfirm: () => {}
      });
      return;
    }
    setConfirmState({
      title: "批量删除卡片",
      message: `确定要删除选中的 ${selectedIds.length} 张卡片吗？该操作无法撤销。`,
      onConfirm: () => {
        const newList = relatives.filter(r => !selectedIds.includes(String(r.id)) && !selectedIds.includes(r.id));
        saveRelatives(newList);
        setSelectedIds([]);
        setIsBatchMode(false);
      }
    });
  };

  const handleBatchMark = () => {
    if (selectedIds.length === 0) return;
    const allSelectedMarked = selectedIds.every(id => markedIds.includes(id));
    let newMarks;
    if (allSelectedMarked) {
      newMarks = markedIds.filter(id => !selectedIds.includes(id));
    } else {
      newMarks = Array.from(new Set([...markedIds, ...selectedIds]));
    }
    setMarkedIds(newMarks);
    localStorage.setItem("marked_relatives", JSON.stringify(newMarks));
    setSelectedIds([]);
    setIsBatchMode(false);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleDeleteRelative = (id: string, e?: any) => {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    setConfirmState({
      title: "删除成员档案",
      message: "确定要删除这张亲戚卡片吗？该操作无法撤销。",
      onConfirm: () => {
        const newList = relatives.filter(r => String(r.id) !== String(id));
        saveRelatives(newList);
      }
    });
  };

  const handleSaveRelative = (data: any) => {
    if (editingRelative) {
      const newList = relatives.map(r => r.id === editingRelative.id ? { ...data, id: r.id } : r);
      saveRelatives(newList);
    } else {
      const newRelative = {
        ...data,
        id: `custom-${Date.now()}`,
        warnings: data.warnings || ["暂无禁忌"]
      };
      saveRelatives([...relatives, newRelative]);
    }
    setIsFormOpen(false);
    setEditingRelative(null);
  };

  const handleUpdateNote = (id: string, note: string) => {
    const newNotes = { ...customNotes, [id]: note };
    setCustomNotes(newNotes);
    localStorage.setItem("relative_notes", JSON.stringify(newNotes));
  };

  const handleUpdateRelative = (id: string, updatedData: any) => {
    const newList = relatives.map(r => r.id === id ? { ...r, ...updatedData } : r);
    saveRelatives(newList);
  };

  // Simple reverse lookup mock for common titles
  const reverseResult = useMemo(() => {
    if (!searchTitle.trim()) return null;
    const allItems = KINSHIP_TABLES.flatMap(t => t.items);
    return allItems.find(item => item.title.includes(searchTitle) || searchTitle.includes(item.title));
  }, [searchTitle]);

  return (
    <div className="p-4 md:p-8 h-full overflow-y-auto">
      <header className="mb-8">
        <h2 className="text-3xl font-bold text-neutral-800">亲戚百科</h2>
        <p className="text-neutral-500">知己知彼，百战不殆。洞察长辈的内心世界。</p>
      </header>

      {/* Wiki Navigation */}
      <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
        <button 
          onClick={() => setActiveSection('cards')}
          className={cn("glass flex items-center gap-2 px-6 py-2 rounded-full whitespace-nowrap", activeSection === 'cards' ? "bg-cinnabar text-white shadow-lg" : "text-neutral-500")}
        >
          <BookOpen size={16} /> 典型性格
        </button>
        <button 
          onClick={() => setActiveSection('tables')}
          className={cn("glass flex items-center gap-2 px-6 py-2 rounded-full whitespace-nowrap", activeSection === 'tables' ? "bg-cinnabar text-white shadow-lg" : "text-neutral-500")}
        >
          <Layers size={16} /> 称呼对照表
        </button>
        <button 
          onClick={() => setActiveSection('confusion')}
          className={cn("glass flex items-center gap-2 px-6 py-2 rounded-full whitespace-nowrap", activeSection === 'confusion' ? "bg-cinnabar text-white shadow-lg" : "text-neutral-500")}
        >
          <Info size={16} /> 易混辨析
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeSection === 'cards' && (
          <motion.div 
            key="cards"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-8"
          >
            <div className="flex items-center justify-between mb-8">
              <h3 className="font-serif text-2xl font-bold text-neutral-800 tracking-tight">典型性格档案</h3>
            </div>

            {/* Floating Action Buttons */}
            <div className="fixed right-6 bottom-32 z-50 flex flex-col gap-4">
              <motion.button 
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => { setEditingRelative(null); setIsFormOpen(true); }}
                className="w-16 h-16 rounded-full bg-cinnabar text-white shadow-[0_20px_50px_rgba(178,34,34,0.3)] flex items-center justify-center transition-all border-4 border-white"
                title="新增亲戚档案"
              >
                <Plus size={32} strokeWidth={3} />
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

            {/* Reverse Search */}
            <div className="glass p-6 rounded-3xl border-2 border-cinnabar/5">
              <div className="flex items-center gap-3 mb-4">
                <ArrowRightLeft className="text-cinnabar" size={20} />
                <h3 className="font-serif text-xl font-bold">反向查询 (称呼 → 关系)</h3>
              </div>
              <div className="relative mb-4">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
                <input 
                  value={searchTitle}
                  onChange={(e) => setSearchTitle(e.target.value)}
                  placeholder="输入称呼，如：表姑"
                  className="w-full glass bg-white/50 pl-11 pr-4 py-3 rounded-2xl outline-none focus:ring-2 ring-cinnabar/20"
                />
              </div>
              
              {reverseResult ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-cinnabar/5 rounded-2xl p-6 border border-cinnabar/10">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1">关系链路径</div>
                      <div className="text-lg font-serif font-bold text-cinnabar">{reverseResult.relation}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1">配偶称呼</div>
                        <div className="text-sm font-medium">{reverseResult.spouse}</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1">子女称呼</div>
                        <div className="text-sm font-medium">{reverseResult.children}</div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : searchTitle ? (
                <div className="text-center py-4 text-neutral-400 italic text-sm">
                  暂无匹配数据，试试输入更通用的称呼（如：舅舅、沈父）
                </div>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {relatives.map((relative) => (
                <FlipCard 
                  key={relative.id} 
                  relative={relative} 
                  note={customNotes[relative.id] || ""}
                  isBatchMode={isBatchMode}
                  isSelected={selectedIds.includes(relative.id)}
                  isMarked={markedIds.includes(relative.id)}
                  onSelect={() => toggleSelect(relative.id)}
                  onToggleMark={() => handleToggleMark(relative.id)}
                  onUpdateNote={(val: string) => handleUpdateNote(relative.id, val)}
                  onUpdateRelative={handleUpdateRelative}
                  onEdit={() => { setEditingRelative(relative); setIsFormOpen(true); }}
                  onDelete={(e: any) => handleDeleteRelative(relative.id, e)}
                  onOpenCustomModal={handleOpenCustomModal}
                  customContents={customContents}
                  onDeleteCustomContent={handleDeleteCustomContent}
                />
              ))}
            </div>

            {/* Batch Toolbar */}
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
                    <span className="text-xl font-serif font-black">{selectedIds.length} 张卡片</span>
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

            {/* Form Modal */}
            <AnimatePresence>
              {isFormOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 pt-16 md:pt-24 pb-28 md:pb-8">
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsFormOpen(false)}
                    className="absolute inset-0 bg-neutral-900/40 backdrop-blur-sm"
                  />
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[calc(100vh-10rem)]"
                  >
                    <div className="p-6 md:p-8 pb-4 border-b border-neutral-100 flex justify-between items-center bg-white sticky top-0 z-10">
                      <h3 className="font-serif text-2xl font-bold">{editingRelative ? "编辑亲戚" : "新增亲戚档案"}</h3>
                      <button onClick={() => setIsFormOpen(false)} className="p-2 hover:bg-neutral-100 rounded-full transition-colors">
                        <X size={20} className="text-neutral-400" />
                      </button>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
                      <RelativeForm 
                        initialData={editingRelative}
                        onSubmit={handleSaveRelative}
                      />
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {activeSection === 'tables' && (
          <motion.div 
            key="tables"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Custom Comparison Entry Card Banner */}
            <div className="flex items-center justify-between mb-4 bg-gradient-to-r from-red-50/50 to-neutral-50/20 p-6 rounded-3xl border-2 border-cinnabar/10 shadow-sm">
              <div>
                <h4 className="font-serif font-black text-neutral-800 text-lg flex items-center gap-1.5">
                  <span>💡 专属家族称呼簿</span>
                </h4>
                <p className="text-xs text-neutral-500 mt-1">扩展或补充带有特定方言、地方特色的亲友称呼称谓与辈分关联</p>
              </div>
              <button
                onClick={() => handleOpenCustomModal('comparison')}
                className="flex items-center gap-1.5 bg-cinnabar hover:bg-neutral-900 text-white px-5 py-2.5 text-xs font-bold rounded-full shadow-lg transition-all active:scale-95 whitespace-nowrap"
              >
                <Plus size={14} strokeWidth={3} /> 添加称呼卡片
              </button>
            </div>

            {/* Custom Comparison Cards Table */}
            {customContents.filter(item => item.type === 'comparison').length > 0 && (
              <div className="glass rounded-3xl overflow-hidden border-2 border-cinnabar animate-in fade-in zoom-in-95 duration-300 shadow-md">
                <div className="bg-cinnabar p-4 border-b border-cinnabar flex justify-between items-center shadow-sm">
                  <h3 className="font-serif font-black text-white flex items-center gap-2">
                    <span>✨ 我的自定义称呼簿 ({customContents.filter(item => item.type === 'comparison').length})</span>
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse bg-white">
                    <thead>
                      <tr className="text-[10px] uppercase tracking-widest text-neutral-400 border-b border-neutral-100 bg-neutral-50/50">
                        <th className="px-6 py-4">基本关系</th>
                        <th className="px-6 py-4">标准称呼</th>
                        <th className="px-6 py-4">配偶</th>
                        <th className="px-6 py-4">下辈</th>
                        <th className="px-6 py-4 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {customContents
                        .filter(item => item.type === 'comparison')
                        .map((item) => (
                          <tr key={item.id} className="hover:bg-neutral-50/50 transition-colors">
                            <td className="px-6 py-4 text-sm text-neutral-600 font-medium">{item.relation || "-"}</td>
                            <td className="px-6 py-4 font-bold text-neutral-800">{item.title || "-"}</td>
                            <td className="px-6 py-4 text-sm text-neutral-500">{item.spouse || "-"}</td>
                            <td className="px-6 py-4 text-sm text-neutral-500">{item.children || "-"}</td>
                            <td className="px-6 py-4 text-right">
                              <div className="inline-flex gap-2">
                                <button
                                  onClick={() => handleOpenCustomModal('comparison', undefined, item)}
                                  className="p-1.5 bg-neutral-50 hover:bg-neutral-100 rounded text-neutral-400 hover:text-neutral-700 transition cursor-pointer z-20"
                                  title="编辑"
                                >
                                  <Edit3 size={12} className="pointer-events-none" />
                                </button>
                                <button
                                  onClick={(e) => handleDeleteCustomContent(item.id, e)}
                                  className="p-1.5 bg-red-50 hover:bg-red-100 rounded text-red-400 hover:text-red-700 transition cursor-pointer z-20"
                                  title="删除"
                                >
                                  <Trash2 size={12} className="pointer-events-none" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Standard Kinship Tables */}
            {KINSHIP_TABLES.map((table, idx) => (
              <div key={idx} className="glass rounded-3xl overflow-hidden border-2 border-cinnabar/5 bg-white shadow-sm">
                <div className="bg-cinnabar/5 p-4 border-b border-cinnabar/5">
                  <h3 className="font-serif font-bold text-cinnabar">{table.category}</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="text-[10px] uppercase tracking-widest text-neutral-400 border-b border-neutral-100">
                        <th className="px-6 py-4">基本关系</th>
                        <th className="px-6 py-4">标准称呼</th>
                        <th className="px-6 py-4">配偶</th>
                        <th className="px-6 py-4">下辈</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {table.items.map((item, i) => (
                        <tr key={i} className="hover:bg-neutral-50/50 transition-colors">
                          <td className="px-6 py-4 text-sm text-neutral-600">{item.relation}</td>
                          <td className="px-6 py-4 font-bold text-neutral-800">{item.title}</td>
                          <td className="px-6 py-4 text-sm text-neutral-500">{item.spouse}</td>
                          <td className="px-6 py-4 text-sm text-neutral-500">{item.children}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </motion.div>
        )}

        {activeSection === 'confusion' && (
          <motion.div 
            key="confusion"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {/* Custom Confusion Entry Banner */}
            <div className="col-span-full flex items-center justify-between mb-2 bg-gradient-to-r from-amber-55 to-orange-50/40 bg-neutral-50/60 p-6 rounded-3xl border-2 border-gold/20 shadow-sm">
              <div>
                <h4 className="font-serif font-black text-neutral-800 text-lg flex items-center gap-1.5">
                  <span>💡 专属易混辨析笔记</span>
                </h4>
                <p className="text-xs text-neutral-500 mt-1">梳理属于你个人家庭的复杂叔伯、堂姑、表亲关系防绕谜语，防止日常叫错称谓</p>
              </div>
              <button
                onClick={() => handleOpenCustomModal('confusion')}
                className="flex items-center gap-1.5 bg-cinnabar hover:bg-neutral-900 text-white px-5 py-2.5 text-xs font-bold rounded-full shadow-lg transition-all active:scale-95 whitespace-nowrap"
              >
                <Plus size={14} strokeWidth={3} /> 添加辨析卡片
              </button>
            </div>

            {/* Render Custom Confusion Cards */}
            {customContents
              .filter(item => item.type === 'confusion')
              .map((item) => (
                <div key={item.id} className="glass p-8 rounded-3xl border-3 border-cinnabar/30 relative overflow-hidden group/card shadow-md bg-gradient-to-b from-white to-neutral-50/20">
                  <div className="absolute top-4 right-4 flex gap-1.5 opacity-0 group-hover/card:opacity-100 transition-opacity z-20 bg-white/80 p-1 rounded-full border border-neutral-100 pointer-events-auto">
                    <button
                      onClick={() => handleOpenCustomModal('confusion', undefined, item)}
                      className="p-1.5 hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 rounded transition cursor-pointer z-20"
                      title="编辑"
                    >
                      <Edit3 size={11} className="pointer-events-none" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteCustomContent(item.id, e);
                      }}
                      className="p-1.5 hover:bg-red-50 text-neutral-300 hover:text-red-500 rounded transition cursor-pointer z-20"
                      title="删除"
                    >
                      <Trash2 size={11} className="pointer-events-none" />
                    </button>
                  </div>
                  
                  <span className="absolute -top-1 -right-1 bg-cinnabar/10 text-cinnabar px-3 py-1 rounded-bl-2xl text-[8px] uppercase tracking-wider font-extrabold shadow-sm">
                    自定义辨析
                  </span>

                  <div className="absolute top-0 right-0 p-4 opacity-5 group-hover/card:opacity-10 transition-opacity">
                    <Info size={80} />
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-cinnabar mb-4">{item.heading}</h3>
                  <p className="text-neutral-700 leading-relaxed mb-4 text-sm font-sans">{item.desc}</p>
                  <div className="bg-gold/10 rounded-2xl p-4 border border-gold/20">
                    <span className="text-[10px] font-bold text-gold uppercase tracking-widest block mb-1">实例说明</span>
                    <p className="text-sm italic text-neutral-600 font-sans">{item.example}</p>
                  </div>
                </div>
              ))}

            {/* Render Standard Confusion Cards */}
            {CONFUSION_DATA.map((item, i) => (
              <div key={i} className="glass p-8 rounded-3xl border-2 border-gold/20 relative overflow-hidden group bg-white shadow-sm">
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                  <Info size={80} />
                </div>
                <h3 className="font-serif text-2xl font-bold text-cinnabar mb-4">{item.title}</h3>
                <p className="text-neutral-700 leading-relaxed mb-4">{item.desc}</p>
                <div className="bg-gold/10 rounded-2xl p-4 border border-gold/20">
                  <span className="text-[10px] font-bold text-gold uppercase tracking-widest block mb-1">实例说明</span>
                  <p className="text-sm italic text-neutral-600">{item.example}</p>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Central Custom Content Modal */}
      <AnimatePresence>
        {isCustomModalOpen && (
          <CustomContentModal
            isOpen={isCustomModalOpen}
            type={customModalType}
            editingItem={editingCustomItem}
            onClose={() => {
              setIsCustomModalOpen(false);
              setEditingCustomItem(null);
            }}
            onSave={handleSaveCustomContent}
          />
        )}
      </AnimatePresence>

      {/* Custom Confirm Dialog Modal */}
      <AnimatePresence>
        {confirmState && (
          <ConfirmModal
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

function ConfirmModal({ isOpen, title, message, isAlert, onConfirm, onClose }: { isOpen: boolean; title: string; message: string; isAlert?: boolean; onConfirm: () => void; onClose: () => void }) {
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

function FlipCard(props: any) {
  const { relative, note, onUpdateNote, onEdit, onDelete, isBatchMode, isSelected, onSelect, isMarked, onToggleMark, onUpdateRelative, onOpenCustomModal, customContents, onDeleteCustomContent } = props;
  const [isFlipped, setIsFlipped] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [backTab, setBackTab] = useState<'info' | 'note' | 'edit'>('info');

  const cardCustomCustoms = useMemo(() => {
    return (customContents || []).filter((item: any) => item.parentId === relative.id && item.type === 'personality');
  }, [customContents, relative.id]);

  const [editName, setEditName] = useState(relative.name);
  const [editDescription, setEditDescription] = useState(relative.description);
  const [editWarnings, setEditWarnings] = useState(relative.warnings ? relative.warnings.join("\n") : "");
  const [editStrategies, setEditStrategies] = useState(
    relative.strategyGroups 
      ? relative.strategyGroups.flatMap((g: any) => g.items).join("\n") 
      : ""
  );

  // Sync edits when relative changes
  useEffect(() => {
    setEditName(relative.name);
    setEditDescription(relative.description);
    setEditWarnings(relative.warnings ? relative.warnings.join("\n") : "");
    setEditStrategies(
      relative.strategyGroups 
        ? relative.strategyGroups.flatMap((g: any) => g.items).join("\n") 
        : ""
    );
  }, [relative]);

  const handleSaveBackEdit = () => {
    const updatedWarnings = editWarnings
      .split("\n")
      .map(s => s.trim())
      .filter(Boolean);
      
    const updatedStrategies = editStrategies
      .split("\n")
      .map(s => s.trim())
      .filter(Boolean);

    const updatedStrategyGroups = [
      {
        title: "💡【应对对策锦囊】",
        items: updatedStrategies
      }
    ];

    if (onUpdateRelative) {
      onUpdateRelative(relative.id, {
        name: editName,
        description: editDescription,
        warnings: updatedWarnings,
        strategyGroups: updatedStrategyGroups
      });
    }
    
    setBackTab('info');
  };

  return (
    <div className={cn(
      "group perspective h-[450px] w-full transition-all duration-500",
      isBatchMode && isSelected && "scale-95"
    )}>
      <motion.div
        className="relative h-full w-full preserve-3d transition-all duration-700"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 20 }}
      >
        {/* Front */}
        <div 
          onClick={() => isBatchMode ? onSelect() : setIsFlipped(!isFlipped)}
          className={cn(
            "glass absolute inset-0 backface-hidden flex flex-col items-center justify-center p-6 rounded-3xl border-2 cursor-pointer transition-all duration-500 group/card",
            isSelected ? "border-cinnabar bg-cinnabar/5 ring-4 ring-cinnabar/10 shadow-2xl" : "border-cinnabar/10 hover:shadow-xl",
            isMarked && !isSelected && "border-gold/30 bg-gold/5"
          )}
        >
          {/* Batch Selection Checkbox */}
          {isBatchMode && (
            <div className="absolute top-6 left-6 z-10">
              <div className={cn(
                "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                isSelected ? "bg-cinnabar border-cinnabar scale-110" : "border-neutral-300"
              )}>
                {isSelected && <X size={14} className="text-white" />}
              </div>
            </div>
          )}

          {/* Marked Indicator */}
          {isMarked && (
            <div className="absolute top-6 left-6 z-10 pointer-events-none">
               {!isBatchMode && <ShieldAlert size={20} className="text-gold opacity-50" />}
            </div>
          )}

          {/* Card Controls */}
          {!isBatchMode && (
            <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover/card:opacity-100 transition-opacity z-50 pointer-events-auto">
              <button 
                onClick={(e) => { e.stopPropagation(); onToggleMark(); }}
                className={cn(
                  "p-2 bg-white/80 backdrop-blur rounded-full shadow-sm transition-all cursor-pointer hover:scale-110 active:scale-95 z-50",
                  isMarked ? "text-gold" : "text-neutral-400 hover:text-gold"
                )}
                title={isMarked ? "取消标记" : "标记此卡片"}
              >
                <ShieldAlert size={14} className="pointer-events-none" />
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); onEdit(); }}
                className="p-2 bg-white/80 backdrop-blur rounded-full shadow-sm text-neutral-400 hover:text-gold transition-all cursor-pointer hover:scale-110 active:scale-95 z-50"
              >
                <Edit3 size={14} className="pointer-events-none" />
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); onDelete(e); }}
                className="p-2 bg-white/80 backdrop-blur rounded-full shadow-sm text-neutral-400 hover:text-cinnabar transition-all cursor-pointer hover:scale-110 active:scale-95 z-50"
              >
                <Trash2 size={14} className="pointer-events-none" />
              </button>
            </div>
          )}

          <motion.div 
            initial={false}
            animate={{ 
              opacity: isFlipped ? 0 : 1, 
              scale: isFlipped ? 0.9 : 1,
              filter: isFlipped ? "blur(8px)" : "blur(0px)"
            }}
            transition={{ 
              duration: 0.4, 
              ease: "easeOut",
              delay: isFlipped ? 0 : 0.3
            }}
            className="flex flex-col items-center justify-center w-full h-full relative"
          >
            <div className="mb-4 text-7xl select-none">{relative.portrait}</div>
            <h3 className="mb-1 font-serif text-2xl font-bold text-neutral-800">{relative.name}</h3>
            <span className="rounded-full bg-cinnabar/5 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-cinnabar mb-4">
              {relative.type}
            </span>
            <p className="text-xs text-neutral-500 text-center line-clamp-2 px-4 mb-8 italic">
              “{relative.description}”
            </p>
            <div className="absolute bottom-2 text-neutral-400 text-[10px] flex items-center justify-center gap-1 uppercase tracking-widest font-bold w-full text-center pointer-events-none select-none">
              <ArrowRightLeft size={10} /> 点击查看绝密应对攻略
            </div>
          </motion.div>
        </div>

        {/* Back */}
        <div 
          className="absolute inset-0 backface-hidden flex flex-col rounded-3xl border border-neutral-200 bg-white shadow-2xl overflow-hidden"
          style={{ transform: "rotateY(180deg)", backfaceVisibility: 'hidden' }}
        >
          <div className="flex-1 relative bg-white flex flex-col h-full text-neutral-800">
            <motion.div 
              initial={false}
              animate={{ opacity: isFlipped ? 1 : 0 }}
              transition={{ duration: 0.4, delay: isFlipped ? 0.3 : 0 }}
              className="w-full h-full flex flex-col"
            >
              {/* Back Card Header - 补全 */}
              <div className="px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
                <div className="flex items-center gap-2 text-left">
                  <span className="text-2xl">{relative.portrait}</span>
                  <div>
                    <h4 className="font-serif font-bold text-lg">{relative.name}</h4>
                    <span className="text-xs text-neutral-500">{relative.type}</span>
                  </div>
                </div>
                <button 
                  onClick={() => setIsFlipped(false)}
                  className="p-1.5 rounded-full hover:bg-neutral-100 text-neutral-400"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Back Card Tabs - 补全 */}
              <div className="flex border-b border-neutral-100">
                <button 
                  onClick={() => setBackTab('info')}
                  className={cn("flex-1 py-2 text-sm font-medium", backTab === 'info' ? "text-cinnabar border-b-2 border-cinnabar font-black" : "text-neutral-400")}
                >
                  核心信息
                </button>
                <button 
                  onClick={() => setBackTab('note')}
                  className={cn("flex-1 py-2 text-sm font-medium", backTab === 'note' ? "text-cinnabar border-b-2 border-cinnabar font-black" : "text-neutral-400")}
                >
                  我的笔记
                </button>
                <button 
                  onClick={() => setBackTab('edit')}
                  className={cn("flex-1 py-2 text-sm font-medium", backTab === 'edit' ? "text-cinnabar border-b-2 border-cinnabar font-black" : "text-neutral-400")}
                >
                  编辑内容
                </button>
              </div>

              {/* Back Card Content - 补全 */}
              <div className="flex-1 overflow-y-auto p-4">
                {backTab === 'info' && (
                  <div className="space-y-4">
                    {/* 基本描述 */}
                    <div>
                      <h5 className="text-xs font-bold uppercase text-neutral-400 mb-1">核心特征</h5>
                      <p className="text-sm text-neutral-700">{relative.description}</p>
                    </div>

                    {/* 禁忌提示 */}
                    <div className="bg-red-50/50 rounded-xl p-3 border border-red-100">
                      <h5 className="text-xs font-bold uppercase text-red-500 mb-1 flex items-center gap-1">
                        <AlertCircle size={12} /> 沟通禁忌
                      </h5>
                      <ul className="text-sm text-neutral-700 space-y-1">
                        {relative.warnings?.map((warning: string, idx: number) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-red-400 mt-1">•</span>
                            <span>{warning}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* 应对策略 */}
                    <div>
                      <h5 className="text-xs font-bold uppercase text-neutral-400 mb-1">应对策略</h5>
                      {relative.strategyGroups?.map((group: any, gIdx: number) => (
                        <div key={gIdx} className="mt-2">
                          <h6 className="text-sm font-bold text-cinnabar">{group.title}</h6>
                          <ul className="text-sm text-neutral-700 space-y-1 mt-1">
                            {group.items?.map((item: string, idx: number) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-cinnabar mt-1">•</span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>

                    {/* 自定义个性内容 */}
                    {cardCustomCustoms.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-neutral-100">
                        <h5 className="text-xs font-bold uppercase text-neutral-400 mb-2 flex items-center gap-1">
                          <Edit3 size={12} /> 我的自定义补充
                        </h5>
                        <div className="space-y-3">
                          {cardCustomCustoms.map((item: any) => (
                            <div key={item.id} className="bg-neutral-50 rounded-xl p-3 relative text-left">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (onDeleteCustomContent) {
                                    onDeleteCustomContent(item.id, e);
                                  }
                                }}
                                className="absolute top-2 right-2 p-1 text-neutral-400 hover:text-red-500 cursor-pointer z-20 hover:scale-115 active:scale-90 transition-all"
                              >
                                <Trash2 size={12} className="pointer-events-none" />
                              </button>
                              <p className="text-sm text-neutral-700">{item.content}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 添加自定义内容按钮 */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onOpenCustomModal) {
                          onOpenCustomModal('personality', relative.id);
                        }
                      }}
                      className="mt-4 w-full py-2 bg-cinnabar/5 border border-cinnabar/20 rounded-xl text-cinnabar text-sm font-medium hover:bg-cinnabar/10 transition-colors"
                    >
                      <Plus size={14} className="inline mr-1" /> 添加自定义补充
                    </button>
                  </div>
                )}

                {backTab === 'note' && (
                  <div className="h-full">
                    <h5 className="text-xs font-bold uppercase text-neutral-400 mb-2">我的私人笔记</h5>
                    <textarea
                      value={note}
                      onChange={(e) => onUpdateNote(e.target.value)}
                      className="w-full h-[200px] p-3 bg-neutral-50 border border-neutral-200 rounded-xl text-sm resize-none outline-none focus:ring-2 focus:ring-cinnabar/20"
                      placeholder="记录关于这位亲戚的重要信息、沟通技巧、喜好禁忌等..."
                    />
                  </div>
                )}

                {backTab === 'edit' && (
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-bold uppercase text-neutral-400 block mb-1">名称</label>
                      <input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full p-2 border border-neutral-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-cinnabar/20"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase text-neutral-400 block mb-1">描述</label>
                      <textarea
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="w-full p-2 border border-neutral-200 rounded-lg text-sm resize-none outline-none focus:ring-2 focus:ring-cinnabar/20"
                        rows={2}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase text-neutral-400 block mb-1">沟通禁忌（每行一条）</label>
                      <textarea
                        value={editWarnings}
                        onChange={(e) => setEditWarnings(e.target.value)}
                        className="w-full p-2 border border-neutral-200 rounded-lg text-sm resize-none outline-none focus:ring-2 focus:ring-cinnabar/20"
                        rows={3}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase text-neutral-400 block mb-1">应对策略（每行一条）</label>
                      <textarea
                        value={editStrategies}
                        onChange={(e) => setEditStrategies(e.target.value)}
                        className="w-full p-2 border border-neutral-200 rounded-lg text-sm resize-none outline-none focus:ring-2 focus:ring-cinnabar/20"
                        rows={4}
                      />
                    </div>
                    <button
                      onClick={handleSaveBackEdit}
                      className="w-full py-2 bg-cinnabar text-white rounded-xl text-sm font-medium hover:bg-cinnabar/90 transition-colors mt-2"
                    >
                      保存修改
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function RelativeForm({ initialData, onSubmit }: { initialData?: any, onSubmit: (data: any) => void }) {
  const [formData, setFormData] = useState({
    name: initialData?.name || "",
    type: initialData?.type || "亲和型",
    portrait: initialData?.portrait || "🧓",
    description: initialData?.description || "",
    warnings: initialData?.warnings?.join(", ") || ""
  });

  const portraits = ["🧓", "👴", "👵", "🧔", "👩", "👨", "🏠", "🧧", "🍵", "🏮"];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      warnings: formData.warnings.split(",").map((s: string) => s.trim()).filter(Boolean)
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex gap-4">
        <div className="flex-1">
          <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5 px-1">头像图标</label>
          <div className="flex flex-wrap gap-2">
            {portraits.map(p => (
              <button
                key={p}
                type="button"
                onClick={() => setFormData({ ...formData, portrait: p })}
                className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center text-xl transition-all",
                  formData.portrait === p ? "bg-cinnabar/10 ring-2 ring-cinnabar" : "bg-neutral-50 hover:bg-neutral-100"
                )}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5 px-1">长辈称呼</label>
          <input 
            required
            value={formData.name}
            onChange={e => setFormData({ ...formData, name: e.target.value })}
            className="w-full bg-neutral-50 border border-neutral-100 rounded-2xl px-4 py-3 text-sm outline-none focus:border-cinnabar/30 transition-colors"
            placeholder="例如：大舅舅"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5 px-1">性格标签</label>
          <select 
            value={formData.type}
            onChange={e => setFormData({ ...formData, type: e.target.value })}
            className="w-full bg-neutral-50 border border-neutral-100 rounded-2xl px-4 py-3 text-sm outline-none appearance-none cursor-pointer"
          >
            <option>亲和型</option>
            <option>严厉型</option>
            <option>好奇型</option>
            <option>沉默型</option>
            <option>传统型</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5 px-1">性格描述</label>
        <textarea 
          required
          value={formData.description}
          onChange={e => setFormData({ ...formData, description: e.target.value })}
          className="w-full bg-neutral-50 border border-neutral-100 rounded-2xl px-4 py-3 text-sm outline-none focus:border-cinnabar/30 transition-colors h-24 resize-none"
          placeholder="简单描述一下这位长辈的性格..."
        />
      </div>

      <div>
        <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5 px-1">避坑指南 (沟通禁忌，用中文或英文逗号隔开)</label>
        <input 
          value={formData.warnings}
          onChange={e => setFormData({ ...formData, warnings: e.target.value })}
          className="w-full bg-neutral-50 border border-neutral-100 rounded-2xl px-4 py-3 text-sm outline-none focus:border-cinnabar/30 transition-colors"
          placeholder="例如：催婚, 问及工资, 夸大别人家孩子"
        />
      </div>

      <button 
        type="submit"
        className="w-full bg-neutral-900 text-white font-bold py-4 rounded-2xl hover:bg-cinnabar transition-all shadow-lg active:scale-95"
      >
        {initialData ? "保存修改" : "确认添加卡片"}
      </button>
    </form>
  );
}

function CustomContentModal({
  isOpen,
  type,
  editingItem,
  onClose,
  onSave
}: {
  isOpen: boolean;
  type: 'personality' | 'comparison' | 'confusion';
  editingItem: any | null;
  onClose: () => void;
  onSave: (data: any) => void;
}) {
  const [content, setContent] = useState("");
  const [relation, setRelation] = useState("");
  const [title, setTitle] = useState("");
  const [spouse, setSpouse] = useState("");
  const [children, setChildren] = useState("");
  const [heading, setHeading] = useState("");
  const [desc, setDesc] = useState("");
  const [example, setExample] = useState("");

  useEffect(() => {
    if (editingItem) {
      setContent(editingItem.content || "");
      setRelation(editingItem.relation || "");
      setTitle(editingItem.title || "");
      setSpouse(editingItem.spouse || "");
      setChildren(editingItem.children || "");
      setHeading(editingItem.heading || "");
      setDesc(editingItem.desc || "");
      setExample(editingItem.example || "");
    } else {
      setContent("");
      setRelation("");
      setTitle("");
      setSpouse("");
      setChildren("");
      setHeading("");
      setDesc("");
      setExample("");
    }
  }, [editingItem, isOpen]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (type === 'personality') {
      onSave({ content });
    } else if (type === 'comparison') {
      onSave({ relation, title, spouse, children });
    } else if (type === 'confusion') {
      onSave({ heading, desc, example });
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 pt-16 md:pt-24 pb-28 md:pb-8">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-neutral-900/65 backdrop-blur-md"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-neutral-100 z-50 text-left flex flex-col max-h-[calc(100vh-10rem)]"
      >
        {/* Header */}
        <div className="p-6 md:p-8 pb-4 border-b border-neutral-100 flex justify-between items-center bg-white sticky top-0 z-10">
          <h3 className="font-serif text-2xl font-black text-neutral-800">
            {editingItem ? "✏️ 修改自定义" : "➕ 新增自定义"}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-400 hover:text-neutral-600 transition">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-5 custom-scrollbar">
            {type === 'personality' && (
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5 px-1">你的秘密防身攻略小妙招 / 话术金句</label>
                <textarea
                  required
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  placeholder="在此写下具体的防怼高商妙招、精辟回话、或逢年过节对付该性格长辈的‘克星’事件..."
                  rows={5}
                  className="w-full bg-neutral-50 border border-neutral-100 rounded-2xl p-4 text-xs outline-none focus:border-cinnabar/30 focus:bg-white transition resize-none font-sans leading-relaxed"
                />
              </div>
            )}

            {type === 'comparison' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5 px-1">基本关系 (如: 妻子的姐夫)</label>
                  <input
                    required
                    value={relation}
                    onChange={e => setRelation(e.target.value)}
                    placeholder="例如: 母亲的表哥的儿子 等等"
                    className="w-full bg-neutral-50 border border-neutral-100 rounded-2xl px-4 py-3 text-xs outline-none focus:border-cinnabar/30 focus:bg-white transition"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5 px-1">标准称呼 (如: 连襟 / 表哥)</label>
                  <input
                    required
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="输入在家庭里应该如何恭敬称呼"
                    className="w-full bg-neutral-50 border border-neutral-100 rounded-2xl px-4 py-3 text-xs outline-none focus:border-cinnabar/30 focus:bg-white transition"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5 px-1">配偶称呼 (选填)</label>
                    <input
                      value={spouse}
                      onChange={e => setSpouse(e.target.value)}
                      placeholder="如: 表嫂"
                      className="w-full bg-neutral-50 border border-neutral-100 rounded-2xl px-4 py-3 text-xs outline-none focus:border-cinnabar/30 focus:bg-white transition"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5 px-1">下辈子女称呼 (选填)</label>
                    <input
                      value={children}
                      onChange={e => setChildren(e.target.value)}
                      placeholder="如: 表侄子"
                      className="w-full bg-neutral-50 border border-neutral-100 rounded-2xl px-4 py-3 text-xs outline-none focus:border-cinnabar/30 focus:bg-white transition"
                    />
                  </div>
                </div>
              </div>
            )}

            {type === 'confusion' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5 px-1">辨析对立概念标题 (如: 「姑表」vs「姨表」)</label>
                  <input
                    required
                    value={heading}
                    onChange={e => setHeading(e.target.value)}
                    placeholder="例如: 堂兄弟vs表兄弟"
                    className="w-full bg-neutral-50 border border-neutral-100 rounded-2xl px-4 py-3 text-sm outline-none focus:border-cinnabar/30 focus:bg-white transition font-serif font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5 px-1">辨析规则与口诀说明</label>
                  <textarea
                    required
                    value={desc}
                    onChange={e => setDesc(e.target.value)}
                    placeholder="用一句话总结容易搞混的核心区别、理清辈分的记忆方式、或家族内部的辈分排布谜题..."
                    rows={3}
                    className="w-full bg-neutral-50 border border-neutral-100 rounded-2xl p-4 text-xs outline-none focus:border-cinnabar/30 focus:bg-white transition resize-none font-sans leading-relaxed"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5 px-1">起底实例与应用实例 (选填)</label>
                  <input
                    value={example}
                    onChange={e => setExample(e.target.value)}
                    placeholder="举个栗子: 姑姑的小孩因为是异姓，属于表亲..."
                    className="w-full bg-neutral-50 border border-neutral-100 rounded-2xl px-4 py-3 text-xs outline-none focus:border-cinnabar/30 focus:bg-white transition font-sans"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="p-6 md:p-8 pt-4 pb-4 border-t border-neutral-100 bg-white flex gap-4 sticky bottom-0">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 text-neutral-500 bg-neutral-100 hover:bg-neutral-200 text-xs font-bold rounded-2xl transition-all"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 py-3 bg-neutral-900 hover:bg-cinnabar text-white text-xs font-bold rounded-2xl transition-all shadow-lg active:scale-95"
            >
              保存记录
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

