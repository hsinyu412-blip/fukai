
import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import SignatureCanvas from './components/SignatureCanvas';
import { User, LeaveRequest, LeaveType, AppView, LeaveStatus } from './types';

const ADMIN_SECRET = 'a3223577';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.LOGIN);
  const [adminCode, setAdminCode] = useState('');
  
  // Database State
  const [users, setUsers] = useState<User[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);

  // Form State (Employee)
  const [empName, setEmpName] = useState('');
  const [leaveDate, setLeaveDate] = useState('');
  const [leaveType, setLeaveType] = useState<LeaveType>('事假');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [signature, setSignature] = useState('');
  const [submissionStatus, setSubmissionStatus] = useState<LeaveStatus | null>(null);

  // Form State (Admin - User Editor)
  const [editId, setEditId] = useState<string | null>(null);
  const [aName, setAName] = useState('');
  const [aStart, setAStart] = useState('');
  const [aAnnual, setAAnnual] = useState<number>(0);

  // Load Data
  useEffect(() => {
    const savedUsers = localStorage.getItem('fk_users');
    const savedLeaves = localStorage.getItem('fk_leaves');
    if (savedUsers) setUsers(JSON.parse(savedUsers));
    if (savedLeaves) setLeaves(JSON.parse(savedLeaves));
  }, []);

  // Save Data
  useEffect(() => {
    localStorage.setItem('fk_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('fk_leaves', JSON.stringify(leaves));
  }, [leaves]);

  const handleAdminLogin = () => {
    if (adminCode === ADMIN_SECRET) {
      setView(AppView.ADMIN);
    } else {
      alert('驗證碼錯誤');
    }
  };

  const handleEmployeeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName || !leaveDate || !startTime || !endTime) {
      alert('請完整填寫資料');
      return;
    }

    const start = new Date(`1970-01-01T${startTime}`);
    const end = new Date(`1970-01-01T${endTime}`);
    const diffHours = (end.getTime() - start.getTime()) / 3600000;

    if (diffHours <= 0) {
      alert('結束時間必須晚於開始時間');
      return;
    }

    const user = users.find(u => u.name.trim() === empName.trim());
    if (!user) {
      alert('查無此員工，請聯繫行政人員。');
      return;
    }

    if (leaveType === '特休') {
      const used = leaves
        .filter(l => l.userName === user.name && l.status === '請假成功' && l.type === '特休')
        .reduce((sum, l) => sum + l.hours, 0);
      const remain = user.annualHours - used;
      if (diffHours > remain) {
        alert(`特休時數不足！剩餘特休：${remain} 小時`);
        return;
      }
    }

    const newRequest: LeaveRequest = {
      id: Date.now().toString(),
      userName: user.name,
      date: leaveDate,
      type: leaveType,
      startTime,
      endTime,
      hours: diffHours,
      status: '待督導簽核',
      signature
    };

    setLeaves(prev => [...prev, newRequest]);
    setSubmissionStatus('待督導簽核');
    alert('申請已送出，請等待督導簽核。');
    
    // Reset form
    setEmpName('');
    setLeaveDate('');
    setStartTime('');
    setEndTime('');
    setSignature('');
  };

  const handleSaveUser = () => {
    if (!aName || !aStart) {
      alert('請填寫完整員工資訊');
      return;
    }

    if (editId) {
      setUsers(prev => prev.map(u => u.id === editId ? { ...u, name: aName, startDate: aStart, annualHours: aAnnual } : u));
      setEditId(null);
      alert('更新成功');
    } else {
      const newUser: User = {
        id: Date.now().toString(),
        name: aName,
        startDate: aStart,
        annualHours: aAnnual
      };
      setUsers(prev => [...prev, newUser]);
      alert('新增成功');
    }
    setAName('');
    setAStart('');
    setAAnnual(0);
  };

  const deleteUser = (id: string) => {
    if (window.confirm('確定要刪除這位員工嗎？這將會保留其請假紀錄但無法繼續以此姓名申請。')) {
      setUsers(prev => prev.filter(u => u.id !== id));
    }
  };

  const approveLeave = (id: string) => {
    setLeaves(prev => prev.map(l => l.id === id ? { ...l, status: '請假成功' } : l));
    alert('已核准請假');
  };

  const renderEmpStats = () => {
    const user = users.find(u => u.name.trim() === empName.trim());
    if (!user) return null;
    const used = leaves
      .filter(l => l.userName === user.name && l.status === '請假成功')
      .reduce((sum, l) => sum + l.hours, 0);
    const remainAnnual = user.annualHours - leaves
      .filter(l => l.userName === user.name && l.status === '請假成功' && l.type === '特休')
      .reduce((sum, l) => sum + l.hours, 0);

    return (
      <div className="mt-2 p-3 bg-teal-50 border border-teal-200 rounded-lg text-teal-800 text-sm">
        <p><strong>累計核准時數：</strong> {used} 小時</p>
        <p><strong>剩餘特休額度：</strong> {remainAnnual} 小時</p>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-grow flex items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-4xl bg-white rounded-2xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
          
          {/* LOGIN VIEW */}
          {view === AppView.LOGIN && (
            <div className="p-8 text-center">
              <h2 className="text-3xl font-bold text-teal-800 mb-2">請選擇系統入口</h2>
              <p className="text-slate-500 mb-8">員工請直接進入申請頁；行政人員請驗證進入後台</p>
              
              <div className="grid md:grid-cols-2 gap-8">
                <div className="p-6 border-2 border-slate-100 rounded-2xl hover:border-teal-500 transition-all flex flex-col">
                  <div className="text-4xl mb-4">✍️</div>
                  <h3 className="text-xl font-bold mb-2">員工請假申請</h3>
                  <p className="text-slate-500 text-sm mb-6 flex-grow">快速填寫假單，支援電子簽名與即時額度查詢</p>
                  <button 
                    onClick={() => setView(AppView.EMPLOYEE)}
                    className="w-full bg-teal-600 text-white py-3 rounded-xl font-bold hover:bg-teal-700 transition-colors shadow-lg shadow-teal-100"
                  >
                    進入申請頁
                  </button>
                </div>

                <div className="p-6 border-2 border-slate-100 rounded-2xl bg-slate-50 flex flex-col">
                  <div className="text-4xl mb-4">⚙️</div>
                  <h3 className="text-xl font-bold mb-2">行政管理後台</h3>
                  <p className="text-slate-500 text-sm mb-4">員工資料維護與請假簽核審查</p>
                  <input 
                    type="password" 
                    placeholder="輸入管理驗證碼"
                    value={adminCode}
                    onChange={(e) => setAdminCode(e.target.value)}
                    className="w-full p-3 border border-slate-300 rounded-xl mb-3 focus:ring-2 focus:ring-teal-500 focus:outline-none transition-all"
                  />
                  <button 
                    onClick={handleAdminLogin}
                    className="w-full bg-slate-800 text-white py-3 rounded-xl font-bold hover:bg-slate-900 transition-colors shadow-lg shadow-slate-200"
                  >
                    驗證進入
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* EMPLOYEE VIEW */}
          {view === AppView.EMPLOYEE && (
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <button onClick={() => setView(AppView.LOGIN)} className="text-teal-600 hover:underline flex items-center gap-1">
                  ← 返回入口
                </button>
                <h2 className="text-2xl font-bold text-teal-800 border-l-4 border-teal-600 pl-4">員工請假申請表單</h2>
              </div>

              <form onSubmit={handleEmployeeSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">員工姓名</label>
                  <input 
                    type="text"
                    placeholder="請輸入您的真實姓名"
                    value={empName}
                    onChange={(e) => {
                      setEmpName(e.target.value);
                      setSubmissionStatus(null);
                    }}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 transition-all"
                  />
                  {renderEmpStats()}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">請假日期</label>
                    <input 
                      type="date"
                      value={leaveDate}
                      onChange={(e) => setLeaveDate(e.target.value)}
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">請假假別</label>
                    <select 
                      value={leaveType}
                      onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 transition-all appearance-none"
                    >
                      <option value="事假">事假</option>
                      <option value="病假">病假</option>
                      <option value="特休">特休</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">開始時間</label>
                    <input 
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">結束時間</label>
                    <input 
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-teal-500 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">申請人電子簽名</label>
                  <SignatureCanvas onSave={setSignature} onClear={() => setSignature('')} />
                </div>

                <button 
                  type="submit"
                  className="w-full bg-teal-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-teal-700 transition-all transform active:scale-[0.98] shadow-lg shadow-teal-100"
                >
                  送出申請單
                </button>

                {submissionStatus && (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-center font-bold">
                    已提交！目前狀態：<span className="bg-amber-400 text-white px-3 py-1 rounded-full text-sm ml-2">{submissionStatus}</span>
                  </div>
                )}
              </form>
            </div>
          )}

          {/* ADMIN VIEW */}
          {view === AppView.ADMIN && (
            <div className="p-8 h-[80vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-8">
                <button onClick={() => setView(AppView.LOGIN)} className="text-slate-500 hover:text-slate-800 flex items-center gap-1 font-medium transition-colors">
                  ← 登出後台
                </button>
                <h2 className="text-2xl font-bold text-slate-800 border-l-4 border-slate-800 pl-4">行政管理後台</h2>
              </div>

              {/* User Editor */}
              <section className="mb-12 bg-slate-50 p-6 rounded-2xl border border-slate-200">
                <h3 className="text-lg font-bold text-slate-700 mb-4 flex items-center gap-2">
                  <span className="bg-slate-700 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>
                  員工名單維護
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  <div>
                    <label className="text-xs font-bold text-slate-500 mb-1 block">姓名</label>
                    <input 
                      type="text" 
                      placeholder="姓名"
                      value={aName}
                      onChange={(e) => setAName(e.target.value)}
                      className="w-full p-3 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 mb-1 block">到職日期</label>
                    <input 
                      type="date" 
                      value={aStart}
                      onChange={(e) => setAStart(e.target.value)}
                      className="w-full p-3 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 mb-1 block">年度特休時數</label>
                    <input 
                      type="number" 
                      placeholder="時數"
                      value={aAnnual}
                      onChange={(e) => setAAnnual(Number(e.target.value))}
                      className="w-full p-3 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    />
                  </div>
                  <button 
                    onClick={handleSaveUser}
                    className="w-full bg-teal-600 text-white p-3 rounded-lg font-bold hover:bg-teal-700 transition-colors shadow-md"
                  >
                    {editId ? '更新員工' : '新增員工'}
                  </button>
                </div>

                <div className="mt-6 overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead className="bg-slate-100 text-slate-600 text-sm">
                      <tr>
                        <th className="p-3 text-left">姓名</th>
                        <th className="p-3 text-left">到職日</th>
                        <th className="p-3 text-center">剩餘特休</th>
                        <th className="p-3 text-center">總計請假</th>
                        <th className="p-3 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {users.length === 0 && (
                        <tr><td colSpan={5} className="p-8 text-center text-slate-400">尚無員工資料</td></tr>
                      )}
                      {users.map(u => {
                        const total = leaves.filter(l => l.userName === u.name && l.status === '請假成功').reduce((s, l) => s + l.hours, 0);
                        const remain = u.annualHours - leaves.filter(l => l.userName === u.name && l.status === '請假成功' && l.type === '特休').reduce((s, l) => s + l.hours, 0);
                        return (
                          <tr key={u.id} className="hover:bg-slate-100 transition-colors">
                            <td className="p-3 font-bold">{u.name}</td>
                            <td className="p-3 text-sm text-slate-600">{u.startDate}</td>
                            <td className="p-3 text-center"><span className="bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full text-xs font-bold">{remain}h</span></td>
                            <td className="p-3 text-center"><span className="text-slate-600 font-medium">{total}h</span></td>
                            <td className="p-3 text-right flex gap-2 justify-end">
                              <button 
                                onClick={() => { setEditId(u.id); setAName(u.name); setAStart(u.startDate); setAAnnual(u.annualHours); }}
                                className="text-teal-600 hover:text-teal-800 text-sm font-medium"
                              >編輯</button>
                              <button onClick={() => deleteUser(u.id)} className="text-red-500 hover:text-red-700 text-sm font-medium">刪除</button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Leaves Pending Approval */}
              <section className="bg-white p-6 rounded-2xl border border-slate-200">
                <h3 className="text-lg font-bold text-slate-700 mb-4 flex items-center gap-2">
                  <span className="bg-teal-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span>
                  待處理請假單 (督導簽核區)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead className="bg-teal-50 text-teal-800 text-sm uppercase tracking-wider">
                      <tr>
                        <th className="p-4 text-left">申請人</th>
                        <th className="p-4 text-left">假別/日期</th>
                        <th className="p-4 text-center">時數</th>
                        <th className="p-4 text-center">簽名</th>
                        <th className="p-4 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {leaves.filter(l => l.status === '待督導簽核').length === 0 && (
                        <tr><td colSpan={5} className="p-12 text-center text-slate-400 bg-slate-50 italic">目前沒有待簽核的申請單</td></tr>
                      )}
                      {leaves.filter(l => l.status === '待督導簽核').map(l => (
                        <tr key={l.id} className="hover:bg-teal-50/30 transition-colors group">
                          <td className="p-4">
                            <div className="font-bold text-slate-800">{l.userName}</div>
                            <div className="text-xs text-slate-400">ID: {l.id}</div>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                                l.type === '特休' ? 'bg-indigo-100 text-indigo-700' : 
                                l.type === '病假' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
                              }`}>{l.type}</span>
                              <span className="text-sm font-medium">{l.date}</span>
                            </div>
                            <div className="text-xs text-slate-500 mt-1">{l.startTime} - {l.endTime}</div>
                          </td>
                          <td className="p-4 text-center font-bold text-slate-700">{l.hours} 小時</td>
                          <td className="p-4 text-center">
                            {l.signature ? (
                              <img src={l.signature} alt="Sign" className="h-10 mx-auto bg-white border border-slate-200 rounded" />
                            ) : (
                              <span className="text-slate-300 text-xs italic">無簽名</span>
                            )}
                          </td>
                          <td className="p-4 text-right">
                            <button 
                              onClick={() => approveLeave(l.id)}
                              className="bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-teal-700 transition-all shadow-lg shadow-teal-100 opacity-0 group-hover:opacity-100 focus:opacity-100"
                            >
                              准核假單
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* History Summary */}
              <section className="mt-8 opacity-60 hover:opacity-100 transition-opacity">
                 <h3 className="text-sm font-bold text-slate-500 mb-2 uppercase tracking-widest">已結案申請紀錄 (最後 5 筆)</h3>
                 <div className="text-xs space-y-1">
                    {leaves.filter(l => l.status === '請假成功').slice(-5).reverse().map(l => (
                      <div key={l.id} className="flex justify-between p-2 bg-slate-50 rounded border border-slate-200">
                        <span>{l.userName} ({l.type})</span>
                        <span>{l.date} | {l.hours}h | <span className="text-green-600 font-bold">已核准</span></span>
                      </div>
                    ))}
                 </div>
              </section>
            </div>
          )}
        </div>
      </main>

      <footer className="text-center p-6 text-slate-400 text-xs">
        &copy; {new Date().getFullYear()} 富凱居家長照機構 版權所有 · 員工請假管理系統 v2.0
      </footer>
    </div>
  );
};

export default App;
