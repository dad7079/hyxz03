
import React, { useState, useEffect, useMemo } from 'react';
import { Book, Volume, ContentSection, ViewMode, ContentTab } from './types';
import { INITIAL_BOOK_DATA, ADMIN_PASSWORD } from './constants';
import { Menu, BookOpen, Settings, LogOut, ChevronRight, ChevronDown, Plus, Trash2, Edit3, Save, Smartphone, Monitor, ArrowUp, ArrowDown, FileText } from 'lucide-react';
import RichTextEditor from './components/RichTextEditor';

// 定义重命名目标类型，支持卷、章节和附录
interface RenameTarget {
  id: string;
  title: string;
  type: 'volume' | 'section' | 'appendix';
  parentVolId?: string;
}

const App: React.FC = () => {
  const [book, setBook] = useState<Book>(() => {
    const saved = localStorage.getItem('huayang_county_annals');
    return saved ? JSON.parse(saved) : INITIAL_BOOK_DATA;
  });

  const [viewMode, setViewMode] = useState<ViewMode>('reader');
  const [activeVolumeId, setActiveVolumeId] = useState<string>(book.volumes[0]?.id || "");
  const [activeSectionId, setActiveSectionId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<ContentTab>('original');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);

  // 编辑与重命名状态
  const [editingSection, setEditingSection] = useState<ContentSection | null>(null);
  const [renameTarget, setRenameTarget] = useState<RenameTarget | null>(null);

  // 持久化存储
  useEffect(() => {
    localStorage.setItem('huayang_county_annals', JSON.stringify(book));
  }, [book]);

  // 监听窗口大小
  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const activeVolume = useMemo(() => 
    book.volumes.find(v => v.id === activeVolumeId), 
    [book, activeVolumeId]
  );

  const activeContent = useMemo(() => {
    if (!activeVolume) return null;
    const sec = activeVolume.sections.find(s => s.id === activeSectionId) || 
                activeVolume.appendices.find(a => a.id === activeSectionId);
    if (sec) return sec;
    
    // 如果卷下无子目，卷本身作为内容节点
    if (activeVolume.sections.length === 0 && activeVolume.appendices.length === 0) {
      return {
        id: activeVolume.id,
        title: activeVolume.title,
        original: activeVolume.original || "",
        translation: activeVolume.translation || "",
        notes: activeVolume.notes || ""
      } as ContentSection;
    }
    return null;
  }, [activeVolume, activeSectionId]);

  const handleLogin = () => {
    if (passwordInput === ADMIN_PASSWORD) {
      if (!isDesktop) {
        setLoginError("管理员后台仅限电脑端访问");
        return;
      }
      setViewMode('admin');
      setPasswordInput("");
      setLoginError("");
    } else {
      setLoginError("密码错误");
    }
  };

  const handleLogout = () => {
    setViewMode('reader');
    setEditingSection(null);
    setRenameTarget(null);
  };

  // 排序逻辑
  const moveItem = <T,>(list: T[], index: number, direction: 'up' | 'down'): T[] => {
    const newList = [...list];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newList.length) return list;
    [newList[index], newList[targetIndex]] = [newList[targetIndex], newList[index]];
    return newList;
  };

  const moveVolume = (index: number, direction: 'up' | 'down') => {
    setBook(prev => ({ ...prev, volumes: moveItem(prev.volumes, index, direction) }));
  };

  const moveSection = (volId: string, type: 'sections' | 'appendices', index: number, direction: 'up' | 'down') => {
    setBook(prev => ({
      ...prev,
      volumes: prev.volumes.map(v => v.id === volId ? { ...v, [type]: moveItem(v[type], index, direction) } : v)
    }));
  };

  // 管理逻辑 - 修复删除按钮的核心逻辑
  const deleteVolume = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm("警告：确定要彻底删除这一卷及其下属的所有章节吗？")) {
      setBook(prev => {
        const updatedVolumes = prev.volumes.filter(v => v.id !== id);
        return { ...prev, volumes: updatedVolumes };
      });
      // 清空当前选中项以防崩溃
      if (activeVolumeId === id) {
        setActiveVolumeId("");
        setActiveSectionId("");
        setEditingSection(null);
      }
    }
  };

  const deleteSection = (e: React.MouseEvent, volId: string, secId: string) => {
    e.stopPropagation();
    if (window.confirm("确定要删除该目录项吗？")) {
      setBook(prev => {
        const updatedVolumes = prev.volumes.map(v => {
          if (v.id === volId) {
            return {
              ...v,
              sections: v.sections.filter(s => s.id !== secId),
              appendices: v.appendices.filter(a => a.id !== secId)
            };
          }
          return v;
        });
        return { ...prev, volumes: updatedVolumes };
      });
      if (activeSectionId === secId) {
        setActiveSectionId("");
        setEditingSection(null);
      }
    }
  };

  const addVolume = () => {
    const newVol: Volume = {
      id: `v${Date.now()}`,
      volumeNumber: book.volumes.length + 1,
      title: "新卷目",
      sections: [],
      appendices: [],
      original: "",
      translation: "",
      notes: ""
    };
    setBook(prev => ({ ...prev, volumes: [...prev.volumes, newVol] }));
    setActiveVolumeId(newVol.id);
    setActiveSectionId("");
    setEditingSection({ id: newVol.id, title: newVol.title, original: "", translation: "", notes: "" });
  };

  const addSection = (volId: string, type: 'sections' | 'appendices') => {
    const newSec: ContentSection = {
      id: `s${Date.now()}`,
      title: "新目录项",
      original: "",
      translation: "",
      notes: ""
    };
    setBook(prev => ({
      ...prev,
      volumes: prev.volumes.map(v => v.id === volId ? { ...v, [type]: [...v[type], newSec] } : v)
    }));
    setActiveSectionId(newSec.id);
    setEditingSection(newSec);
  };

  const saveContentChanges = () => {
    if (!editingSection) return;
    setBook(prev => ({
      ...prev,
      volumes: prev.volumes.map(v => {
        // 更新卷目本体
        if (v.id === editingSection.id) {
          if (v.sections.length === 0 && v.appendices.length === 0) {
            return { ...v, title: editingSection.title, original: editingSection.original, translation: editingSection.translation, notes: editingSection.notes };
          }
        }
        // 更新卷下的章节或附录
        return {
          ...v,
          sections: v.sections.map(s => s.id === editingSection.id ? { ...editingSection } : s),
          appendices: v.appendices.map(a => a.id === editingSection.id ? { ...editingSection } : a)
        };
      })
    }));
    setEditingSection(null);
    alert("全书内容已更新并保存");
  };

  const executeRename = () => {
    if (!renameTarget) return;
    const { id, title, type, parentVolId } = renameTarget;
    
    setBook(prev => ({
      ...prev,
      volumes: prev.volumes.map(v => {
        if (type === 'volume' && v.id === id) return { ...v, title };
        if (parentVolId === v.id) {
          return {
            ...v,
            sections: v.sections.map(s => s.id === id ? { ...s, title } : s),
            appendices: v.appendices.map(a => a.id === id ? { ...a, title } : a)
          };
        }
        return v;
      })
    }));
    setRenameTarget(null);
  };

  return (
    <div className="min-h-screen bg-stone-50">
      {/* 阅读模式 */}
      {viewMode === 'reader' && (
        <div className="flex flex-col h-screen overflow-hidden lg:flex-row">
          <header className="lg:hidden flex items-center justify-between p-4 bg-stone-900 text-white sticky top-0 z-50">
            <button onClick={() => setIsSidebarOpen(true)} className="p-1"><Menu size={24} /></button>
            <h1 className="text-lg font-bold">《{book.title}》</h1>
            <button onClick={() => setViewMode('login')} className="p-1"><Settings size={20} /></button>
          </header>

          {isSidebarOpen && <div className="fixed inset-0 bg-black/50 z-[60] lg:hidden" onClick={() => setIsSidebarOpen(false)} />}

          <aside className={`fixed lg:static inset-y-0 left-0 w-72 bg-stone-50 border-r border-stone-200 z-[70] transition-transform duration-300 transform lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
            <div className="h-full flex flex-col">
              <div className="p-6 border-b border-stone-200 hidden lg:block">
                <h1 className="text-xl font-bold text-stone-800 leading-tight">{book.edition}<br /><span className="text-2xl text-amber-900 serif-text">《{book.title}》</span></h1>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <h2 className="text-xs font-bold text-stone-400 uppercase tracking-widest mb-4">全书目录</h2>
                {book.volumes.map(v => {
                  const hasSubItems = v.sections.length > 0 || v.appendices.length > 0;
                  const isSelected = activeVolumeId === v.id;
                  return (
                    <div key={v.id} className="mb-2">
                      <div onClick={() => { setActiveVolumeId(v.id); if (!hasSubItems) { setActiveSectionId(""); setIsSidebarOpen(false); } }} className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${isSelected ? 'bg-stone-200 font-bold text-amber-900 shadow-inner' : 'hover:bg-stone-100'}`}>
                        <div className="flex items-center gap-2">
                          {hasSubItems ? <BookOpen size={18} className="text-amber-800" /> : <FileText size={18} className="text-amber-600" />}
                          <span>{v.title}</span>
                        </div>
                        {hasSubItems && (isSelected ? <ChevronDown size={16} /> : <ChevronRight size={16} />)}
                      </div>
                      {isSelected && hasSubItems && (
                        <div className="ml-6 mt-1 space-y-1 border-l border-stone-200">
                          {v.sections.map(s => (
                            <div key={s.id} onClick={() => { setActiveSectionId(s.id); setIsSidebarOpen(false); }} className={`p-2 pl-4 text-sm rounded cursor-pointer transition-all ${activeSectionId === s.id ? 'text-amber-700 font-bold bg-amber-50' : 'text-stone-600 hover:text-stone-900 hover:pl-5'}`}>{s.title}</div>
                          ))}
                          {v.appendices.length > 0 && (
                             <>
                               <div className="px-4 py-1 text-[10px] text-stone-400 font-bold uppercase tracking-tighter opacity-50">附录</div>
                               {v.appendices.map(a => (
                                  <div key={a.id} onClick={() => { setActiveSectionId(a.id); setIsSidebarOpen(false); }} className={`p-2 pl-4 text-sm rounded cursor-pointer transition-all ${activeSectionId === a.id ? 'text-amber-700 font-bold bg-amber-50' : 'text-stone-600 hover:text-stone-900 hover:pl-5'}`}>{a.title}</div>
                               ))}
                             </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="p-4 border-t border-stone-200 hidden lg:flex">
                <button onClick={() => setViewMode('login')} className="flex items-center gap-2 text-stone-400 hover:text-amber-800 text-sm transition-colors"><Settings size={16} /> 系统管理</button>
              </div>
            </div>
          </aside>

          <main className="flex-1 overflow-y-auto bg-stone-100">
            {activeContent ? (
              <div className="p-4 lg:p-10 max-w-4xl mx-auto w-full min-h-full">
                <div className="bg-white shadow-xl rounded-2xl overflow-hidden border border-stone-200 min-h-full flex flex-col">
                  <div className="flex border-b border-stone-100 bg-stone-50/80 sticky top-0 z-10 backdrop-blur-lg">
                    {(['original', 'translation', 'notes'] as ContentTab[]).map(tab => (
                      <button key={tab} onClick={() => setActiveTab(tab)} className={`flex-1 py-4 px-6 text-sm font-bold transition-all relative ${activeTab === tab ? 'text-amber-900 bg-white' : 'text-stone-400 hover:text-stone-600 hover:bg-stone-50'}`}>
                        {tab === 'original' ? '正文原文' : tab === 'translation' ? '白话译文' : '注释考辨'}
                        {activeTab === tab && <div className="absolute bottom-0 left-0 right-0 h-1 bg-amber-700 shadow-[0_-2px_8px_rgba(180,83,9,0.3)]" />}
                      </button>
                    ))}
                  </div>
                  <div className="p-8 lg:p-16 flex-1">
                    <h2 className="text-4xl font-bold text-stone-900 mb-10 border-b-2 border-amber-50 pb-6 serif-text text-center tracking-widest">{activeContent.title}</h2>
                    <div className="serif-text leading-relaxed text-xl text-stone-800 prose prose-stone max-w-none prose-p:mb-6 prose-p:indent-8" dangerouslySetInnerHTML={{ __html: (activeContent as any)[activeTab] || `<p class="text-stone-300 italic text-center py-20">此项暂无数字化内容，正在编撰中...</p>` }} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-12 text-stone-300">
                <BookOpen size={80} strokeWidth={0.5} className="mb-6 opacity-30 animate-pulse" />
                <p className="text-xl serif-text">《{book.title}》数字化平台</p>
                <p className="text-sm mt-2 font-light">请从侧边栏选取篇目阅读</p>
              </div>
            )}
          </main>
        </div>
      )}

      {/* 登录页面 */}
      {viewMode === 'login' && (
        <div className="min-h-screen flex items-center justify-center bg-stone-900 p-6 relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 pointer-events-none serif-text text-white text-9xl flex flex-wrap gap-20 items-center justify-center select-none font-bold">华阳县志</div>
          <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl p-10 relative z-10 border border-white/20">
            <div className="text-center mb-8">
              <div className="bg-amber-100 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 rotate-3"><Settings className="text-amber-700" size={40} /></div>
              <h2 className="text-3xl font-bold text-stone-800">平台后台管理</h2>
              <p className="text-stone-400 text-sm mt-2">请输入管理密码以继续</p>
            </div>
            <div className="space-y-6">
              <input type="password" autoFocus value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleLogin()} className="w-full p-4 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 transition-all text-center text-lg tracking-widest" placeholder="••••••" />
              {loginError && <div className="p-3 bg-red-50 text-red-500 text-sm rounded-lg text-center animate-bounce">{loginError}</div>}
              <button onClick={handleLogin} disabled={!isDesktop} className="w-full bg-stone-900 hover:bg-stone-800 text-white font-bold py-4 rounded-xl shadow-lg transition-all active:scale-95 disabled:opacity-50">验证并登录</button>
              <button onClick={() => setViewMode('reader')} className="w-full text-stone-400 hover:text-stone-600 text-sm transition-colors py-2">放弃管理，返回阅读</button>
            </div>
          </div>
        </div>
      )}

      {/* 管理后台 */}
      {viewMode === 'admin' && (
        <div className="flex h-screen overflow-hidden bg-stone-50">
          <aside className="w-80 border-r border-stone-200 bg-white flex flex-col shadow-2xl z-20">
            <div className="p-5 bg-stone-900 text-white flex items-center justify-between">
              <span className="font-bold flex items-center gap-2"><Settings size={18} /> 数字化档案馆</span>
              <button onClick={handleLogout} className="p-2 hover:bg-white/10 rounded-lg transition-colors"><LogOut size={18} /></button>
            </div>
            <div className="p-4 border-b border-stone-100">
              <button onClick={addVolume} className="w-full flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white py-3 rounded-xl font-bold shadow-lg shadow-amber-900/10 transition-all active:scale-95"><Plus size={18} /> 新增卷目</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {book.volumes.map((v, vIdx) => {
                const hasSubItems = v.sections.length > 0 || v.appendices.length > 0;
                const isVolSelected = activeVolumeId === v.id;
                return (
                  <div key={v.id} className={`border rounded-xl overflow-hidden transition-all ${isVolSelected ? 'border-amber-300 ring-4 ring-amber-50 shadow-md' : 'border-stone-100 shadow-sm'}`}>
                    <div className={`p-3 flex items-center justify-between group cursor-pointer ${isVolSelected ? 'bg-amber-50/50' : 'bg-white hover:bg-stone-50'}`} onClick={() => { setActiveVolumeId(v.id); if (!hasSubItems) { setActiveSectionId(""); setEditingSection({ ...v } as any); } }}>
                      <div className="flex-1 font-bold text-sm truncate pr-2 flex items-center gap-2">
                         {!hasSubItems ? <FileText size={14} className="text-amber-600" /> : <BookOpen size={14} className="text-stone-400" />}
                         {v.title}
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                         <button type="button" title="上移" onClick={(e) => { e.stopPropagation(); moveVolume(vIdx, 'up'); }} disabled={vIdx === 0} className="p-1 hover:text-amber-700 disabled:opacity-10"><ArrowUp size={14} /></button>
                         <button type="button" title="下移" onClick={(e) => { e.stopPropagation(); moveVolume(vIdx, 'down'); }} disabled={vIdx === book.volumes.length - 1} className="p-1 hover:text-amber-700 disabled:opacity-10"><ArrowDown size={14} /></button>
                         <button type="button" title="重命名" onClick={(e) => { e.stopPropagation(); setRenameTarget({ id: v.id, title: v.title, type: 'volume' }); setEditingSection(null); }} className="p-1 hover:text-blue-600"><Edit3 size={14} /></button>
                         <button type="button" title="删除" onClick={(e) => deleteVolume(e, v.id)} className="p-1 hover:text-red-600"><Trash2 size={14} /></button>
                      </div>
                    </div>
                    {isVolSelected && (
                      <div className="p-3 bg-stone-50/50 space-y-2 border-t border-stone-100">
                        <div className="flex items-center justify-between px-2 text-[10px] text-stone-400 uppercase font-bold tracking-widest">
                          章节篇目
                          <button type="button" onClick={(e) => { e.stopPropagation(); addSection(v.id, 'sections'); }} className="text-amber-700 hover:bg-amber-200 p-1 rounded-md transition-colors"><Plus size={14} /></button>
                        </div>
                        {v.sections.map((s, sIdx) => (
                          <div key={s.id} onClick={() => { setActiveSectionId(s.id); setEditingSection({...s}); }} className={`flex items-center justify-between p-2 rounded-lg text-sm group cursor-pointer transition-all ${activeSectionId === s.id ? 'bg-white shadow-sm border border-amber-200 text-amber-900 font-bold' : 'hover:bg-white text-stone-600'}`}>
                            <span className="truncate flex-1 pr-2">{s.title}</span>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button type="button" onClick={(e) => { e.stopPropagation(); moveSection(v.id, 'sections', sIdx, 'up'); }} disabled={sIdx === 0} className="disabled:opacity-20"><ArrowUp size={12} /></button>
                              <button type="button" onClick={(e) => { e.stopPropagation(); moveSection(v.id, 'sections', sIdx, 'down'); }} disabled={sIdx === v.sections.length - 1} className="disabled:opacity-20"><ArrowDown size={12} /></button>
                              <button type="button" onClick={(e) => { e.stopPropagation(); setRenameTarget({ id: s.id, title: s.title, type: 'section', parentVolId: v.id }); setEditingSection(null); }} className="hover:text-blue-600"><Edit3 size={12} /></button>
                              <button type="button" onClick={(e) => deleteSection(e, v.id, s.id)} className="hover:text-red-600"><Trash2 size={12} /></button>
                            </div>
                          </div>
                        ))}
                        <div className="flex items-center justify-between px-2 mt-4 text-[10px] text-stone-400 uppercase font-bold tracking-widest">
                          附录考记
                          <button type="button" onClick={(e) => { e.stopPropagation(); addSection(v.id, 'appendices'); }} className="text-amber-700 hover:bg-amber-200 p-1 rounded-md transition-colors"><Plus size={14} /></button>
                        </div>
                        {v.appendices.map((a, aIdx) => (
                          <div key={a.id} onClick={() => { setActiveSectionId(a.id); setEditingSection({...a}); }} className={`flex items-center justify-between p-2 rounded-lg text-sm group cursor-pointer transition-all ${activeSectionId === a.id ? 'bg-white shadow-sm border border-amber-200 text-amber-900 font-bold' : 'hover:bg-white text-stone-600'}`}>
                            <span className="truncate flex-1 pr-2">{a.title}</span>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button type="button" onClick={(e) => { e.stopPropagation(); moveSection(v.id, 'appendices', aIdx, 'up'); }} disabled={aIdx === 0} className="disabled:opacity-20"><ArrowUp size={12} /></button>
                              <button type="button" onClick={(e) => { e.stopPropagation(); moveSection(v.id, 'appendices', aIdx, 'down'); }} disabled={aIdx === v.appendices.length - 1} className="disabled:opacity-20"><ArrowDown size={12} /></button>
                              <button type="button" onClick={(e) => { e.stopPropagation(); setRenameTarget({ id: a.id, title: a.title, type: 'appendix', parentVolId: v.id }); setEditingSection(null); }} className="hover:text-blue-600"><Edit3 size={12} /></button>
                              <button type="button" onClick={(e) => deleteSection(e, v.id, a.id)} className="hover:text-red-600"><Trash2 size={12} /></button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>

          <main className="flex-1 overflow-y-auto p-10 bg-white">
            {editingSection ? (
              <div className="max-w-5xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-5 duration-500">
                <div className="flex items-center justify-between border-b-2 border-stone-50 pb-8 sticky top-0 bg-white/95 backdrop-blur z-20">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="bg-stone-50 p-2 rounded-lg text-stone-400"><FileText size={20} /></div>
                    <input type="text" value={editingSection.title} onChange={(e) => setEditingSection({ ...editingSection, title: e.target.value })} className="bg-transparent text-4xl font-bold text-stone-800 outline-none border-b-4 border-transparent focus:border-amber-600/30 transition-all flex-1 px-2 serif-text" />
                  </div>
                  <button onClick={saveContentChanges} className="flex items-center gap-2 bg-stone-900 hover:bg-amber-900 text-white px-10 py-4 rounded-2xl font-bold shadow-2xl transition-all active:scale-95"><Save size={22} /> 保存数字化版本</button>
                </div>
                <div className="grid grid-cols-1 gap-16 pb-40">
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-stone-800 flex items-center gap-2"><div className="w-1.5 h-6 bg-amber-600 rounded-full" /> 古籍原文</h3>
                      <span className="text-xs text-stone-400 font-mono">ORIGINAL TEXT</span>
                    </div>
                    <RichTextEditor value={editingSection.original} onChange={(val) => setEditingSection({ ...editingSection, original: val })} />
                  </section>
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-stone-800 flex items-center gap-2"><div className="w-1.5 h-6 bg-blue-600 rounded-full" /> 白话译文</h3>
                      <span className="text-xs text-stone-400 font-mono">VERNACULAR TRANSLATION</span>
                    </div>
                    <RichTextEditor value={editingSection.translation} onChange={(val) => setEditingSection({ ...editingSection, translation: val })} />
                  </section>
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-stone-800 flex items-center gap-2"><div className="w-1.5 h-6 bg-emerald-600 rounded-full" /> 数字化考证</h3>
                      <span className="text-xs text-stone-400 font-mono">ANNOTATIONS & RESEARCH</span>
                    </div>
                    <RichTextEditor value={editingSection.notes} onChange={(val) => setEditingSection({ ...editingSection, notes: val })} />
                  </section>
                </div>
              </div>
            ) : renameTarget ? (
              <div className="h-full flex flex-col items-center justify-center space-y-10 animate-in zoom-in-95 duration-300">
                 <div className="text-center">
                   <div className="text-amber-600 bg-amber-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"><Edit3 size={32} /></div>
                   <h2 className="text-3xl font-bold text-stone-800">
                    重命名{renameTarget.type === 'volume' ? '卷目' : renameTarget.type === 'section' ? '章节' : '附录'}
                   </h2>
                   <p className="text-stone-400 text-sm mt-3">新名称将实时同步至前台目录和后台索引</p>
                 </div>
                 <input 
                  type="text" value={renameTarget.title} 
                  onChange={(e) => setRenameTarget({ ...renameTarget, title: e.target.value })} 
                  className="w-full max-w-xl text-center text-5xl font-bold bg-transparent border-b-8 border-amber-500/20 focus:border-amber-500 outline-none p-6 serif-text transition-all" 
                  autoFocus 
                  onKeyDown={(e) => e.key === 'Enter' && executeRename()}
                />
                 <div className="flex gap-6 w-full max-w-sm">
                   <button onClick={executeRename} className="flex-1 bg-amber-600 text-white py-5 rounded-3xl font-bold hover:bg-amber-700 shadow-xl shadow-amber-200 transition-all active:scale-95">提交更改</button>
                   <button onClick={() => setRenameTarget(null)} className="flex-1 bg-stone-100 text-stone-600 py-5 rounded-3xl font-bold hover:bg-stone-200 transition-all">取消</button>
                 </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-stone-200">
                <Monitor size={120} strokeWidth={0.5} className="mb-8 opacity-20" />
                <p className="text-3xl font-light text-stone-400 serif-text text-center leading-relaxed">数字化管理工作台<br/><span className="text-sm mt-6 block text-stone-300 font-sans tracking-widest">请从左侧选择目录项进行操作</span></p>
                <div className="mt-12 grid grid-cols-3 gap-10">
                   <div className="flex flex-col items-center gap-3"><div className="p-4 bg-stone-50 rounded-2xl text-stone-400"><Edit3 size={24} /></div><span className="text-xs text-stone-400 font-bold">快捷更名</span></div>
                   <div className="flex flex-col items-center gap-3"><div className="p-4 bg-stone-50 rounded-2xl text-stone-400"><Trash2 size={24} /></div><span className="text-xs text-stone-400 font-bold">物理删除</span></div>
                   <div className="flex flex-col items-center gap-3"><div className="p-4 bg-stone-50 rounded-2xl text-stone-400"><ArrowUp size={24} /></div><span className="text-xs text-stone-400 font-bold">顺序调整</span></div>
                </div>
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
};

export default App;
