import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import ExpenseModal from '../expenses/ExpenseModal';

const AppLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [selectedGroupIdForExpense, setSelectedGroupIdForExpense] = useState(null);

  const handleOpenExpenseModal = (groupId = null) => {
    setSelectedGroupIdForExpense(groupId);
    setExpenseModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onOpenNewExpense={() => handleOpenExpenseModal()}
      />

      {/* Main Content Area */}
      <div className="lg:pl-64 flex flex-col flex-1 min-w-0">
        <Navbar
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenNewExpense={() => handleOpenExpenseModal()}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet context={{ openExpenseModal: handleOpenExpenseModal }} />
        </main>
      </div>

      {/* Global Expense Modal */}
      {expenseModalOpen && (
        <ExpenseModal
          isOpen={expenseModalOpen}
          initialGroupId={selectedGroupIdForExpense}
          onClose={() => setExpenseModalOpen(false)}
          onSuccess={() => {
            setExpenseModalOpen(false);
            // Trigger refresh event
            window.dispatchEvent(new CustomEvent('splitmate:data-updated'));
          }}
        />
      )}
    </div>
  );
};

export default AppLayout;
