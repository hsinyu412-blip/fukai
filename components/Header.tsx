
import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="bg-teal-700 text-white shadow-lg p-6 flex items-center gap-6">
      <div className="bg-white p-1 rounded-full overflow-hidden w-14 h-14 flex items-center justify-center">
         <img src="https://picsum.photos/seed/care/100/100" alt="Logo" className="w-full h-full object-cover" />
      </div>
      <div>
        <h1 className="text-2xl font-bold tracking-wide leading-none">富凱居家長照機構</h1>
        <div className="text-teal-100 text-sm mt-1">員工請假管理系統 · 數位化申報平台</div>
      </div>
    </header>
  );
};

export default Header;
