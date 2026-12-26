import React, { useState } from 'react';
import { dbService } from '../../services/db';
import { useAuth } from '../../contexts/AuthContext';
import { PaymentRecord, Student } from '../../types';
import { CreditCard, Plus, Trash2, Edit, CheckCircle2, AlertTriangle, X, Loader2 } from 'lucide-react';

export const PaymentManagement: React.FC = () => {
  const { language, t } = useAuth();
  const [payments, setPayments] = useState<PaymentRecord[]>(() => dbService.getPayments());
  const students = dbService.getStudents();

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [month, setMonth] = useState('January 2026');
  const [totalFee, setTotalFee] = useState(1000);
  const [paidAmount, setPaidAmount] = useState(1000);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [remarks, setRemarks] = useState('');

  // Deletion modal state
  const [paymentToDelete, setPaymentToDelete] = useState<PaymentRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Editing payment state
  const [editingPayment, setEditingPayment] = useState<PaymentRecord | null>(null);

  const [successMsg, setSuccessMsg] = useState('');

  const monthsList = [
    'January 2026', 'February 2026', 'March 2026', 'April 2026', 'May 2026', 'June 2026',
    'July 2026', 'August 2026', 'September 2026', 'October 2026', 'November 2026', 'December 2026'
  ];

  const handleStudentSelect = (stuId: string) => {
    setSelectedStudentId(stuId);
    const stu = students.find(s => s.id === stuId);
    if (stu) {
      setTotalFee(stu.monthlyFee || 1000);
      setPaidAmount(stu.monthlyFee || 1000);
    }
  };

  const handleAddPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find(s => s.id === selectedStudentId);
    if (!stu) return;

    const dueAmount = Math.max(0, totalFee - paidAmount);
    const status: 'Paid' | 'Partial' | 'Unpaid' =
      paidAmount >= totalFee ? 'Paid' :
      paidAmount > 0 ? 'Partial' : 'Unpaid';

    dbService.addPayment({
      studentId: stu.studentId,
      studentUid: stu.id,
      studentName: stu.name,
      month,
      year: 2026,
      totalFee,
      paidAmount,
      dueAmount,
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod,
      remarks,
      status
    });

    setPayments(dbService.getPayments());
    setShowAddModal(false);
    setSelectedStudentId('');
    setRemarks('');
    setSuccessMsg(language === 'bn' ? 'à¦ªà§‡à¦®à§‡à¦¨à§à¦Ÿ à¦¸à¦«à¦²à¦à¦¾à¦¬à§‡ à¦¯à§‹à¦— à¦•à¦°à¦¾ à¦¹à§Ÿà§‡à¦›à§‡à¥¤' : 'Payment added successfully.');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleConfirmDelete = async () => {
    if (!paymentToDelete) return;
    setIsDeleting(true);
    setDeleteError('');

    try {
      await dbService.deletePayment(paymentToDelete.id);
      setPayments(dbService.getPayments());
      setPaymentToDelete(null);
      setSuccessMsg(language === 'bn' ? 'à¦ªà§‡à¦®à§‡à¦¨à§à¦Ÿ à¦°à§‡à¦•à¦°à§à¦¡ à¦¸à¦«à¦²à¦à¦¾à¦¬à§‡ à¦®à§à¦›à§‡ à¦«à§‡à¦²à¦¾ à¦¹à§Ÿà§‡à¦›à§‡à¥।' : 'Payment record deleted successfully.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (error: any) {
      setDeleteError(error.message || 'Failed to delete payment record.');
    } finally {
      setIsDeleting(false);
    }
  };
  const handleUpdatePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;

    const dueAmount = Math.max(0, editingPayment.totalFee - editingPayment.paidAmount);
    const status: 'Paid' | 'Partial' | 'Unpaid' =
      editingPayment.paidAmount >= editingPayment.totalFee ? 'Paid' :
      editingPayment.paidAmount > 0 ? 'Partial' : 'Unpaid';

    const updatedPayment = { ...editingPayment, dueAmount, status };
    const allPayments = dbService.getPayments();
    const index = allPayments.findIndex(p => p.id === updatedPayment.id);
    if (index !== -1) {
      allPayments[index] = updatedPayment;
      dbService.savePayments(allPayments);
      setPayments(dbService.getPayments());
      setEditingPayment(null);
      setSuccessMsg(language === 'bn' ? 'à¦ªà§‡à¦®à§‡à¦¨à§à¦Ÿ à¦°à§‡à¦•à¦°à§à¦¡ à¦†à¦ªà¦¡à§‡à¦Ÿ à¦•à¦°à¦¾ à¦¹à§Ÿà§‡à¦›à§‡à¥।' : 'Payment record updated successfully.');
      setTimeout(() => setSuccessMsg(''), 3000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#263445]">{t.monthlyPayment}</h1>
          <p className="text-sm text-[#718096]">
            {language === 'bn' ? 'à¦¶à¦¿à¦•à§à¦·à¦¾à¦°à§à¦¥à§€à¦¦à§‡à¦° à¦®à¦¾à¦¸à¦¿à¦• à¦¬à§‡à¦¤à¦¨ à¦“ à¦«à¦¿ à¦¬à§à¦¯à¦¬à¦¸à§à¦¥à¦¾à¦ªà¦¨à¦¾' : 'Manage student monthly fee payments'}
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-[#175B9A] hover:bg-[#2688D8] text-white font-semibold px-5 py-2.5 rounded-xl shadow-md transition flex items-center gap-2 text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>{language === 'bn' ? 'à¦ªà§‡à¦®à§‡à¦¨à§à¦Ÿ à¦¯à§‹à¦— à¦•à¦°à§à¦¨' : 'Add Payment'}</span>
        </button>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-xl text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Payments Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-[#E5EDF5] overflow-hidden">
        {payments.length === 0 ? (
          <div className="text-center py-12 text-[#718096]">
            <CreditCard className="w-12 h-12 mx-auto text-gray-300 mb-2" />
            <p>{t.noDataFound}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F0F7FF] text-[#263445] text-xs font-semibold uppercase tracking-wider">
                  <th className="p-4">{t.studentId}</th>
                  <th className="p-4">{t.studentName}</th>
                  <th className="p-4">{t.month}</th>
                  <th className="p-4">{t.totalFee}</th>
                  <th className="p-4">{t.paidAmount}</th>
                  <th className="p-4">{t.dueAmount}</th>
                  <th className="p-4">{t.status}</th>
                  <th className="p-4 text-right">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EDF5] text-sm text-[#263445]">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F0F7FF]/50 transition">
                    <td className="p-4 font-mono font-bold text-[#175B9A]">{p.studentId}</td>
                    <td className="p-4 font-semibold">{p.studentName}</td>
                    <td className="p-4">{p.month}</td>
                    <td className="p-4 font-mono">à§³ {p.totalFee}</td>
                    <td className="p-4 font-mono text-emerald-600 font-semibold">à§³ {p.paidAmount}</td>
                    <td className="p-4 font-mono font-semibold text-red-600">à§³ {p.dueAmount}</td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        p.status === 'Paid' ? 'bg-emerald-50 text-emerald-700' :
                        p.status === 'Partial' ? 'bg-amber-50 text-amber-700' :
                        'bg-red-50 text-red-700'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => setEditingPayment(p)}
                        title="Edit Payment"
                        className="p-1.5 rounded-lg bg-blue-50 text-[#2688D8] hover:bg-[#2688D8] hover:text-white transition inline-flex items-center justify-center"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setPaymentToDelete(p)}
                        title="Delete Payment"
                        className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {paymentToDelete && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#263445]">
                  {language === 'bn' ? 'à¦ªà§‡à¦®à§‡à¦¨à§à¦Ÿ à¦°à§‡à¦•à¦°à§à¦¡ à¦®à§à¦›à§‡ à¦«à§‡à¦²à¦¾ à¦¨à¦¿à¦¶à§à¦šà¦¿à¦¤ à¦•à¦°à§à¦¨' : 'Confirm Payment Deletion'}
                </h3>
                <p className="text-xs text-[#718096]">
                  {language === 'bn' ? 'à¦à¦‡ à¦•à¦¾à¦œà¦Ÿà¦¿ à¦¸à§à¦¥à¦¾à§Ÿà§€ à¦à¦¬à¦‚ à¦…à¦ªà¦¾à¦°à§à¦¥à¦¿à¦¬à¥।' : 'This action is permanent and cannot be undone.'}
                </p>
              </div>
            </div>

            {deleteError && (
              <div className="bg-red-50 border border-red-200 p-3 rounded-xl text-xs text-red-700">
                {deleteError}
              </div>
            )}

            <div className="bg-[#F0F7FF] p-4 rounded-xl space-y-2 text-sm border border-[#E5EDF5]">
              <div className="flex justify-between">
                <span className="text-[#718096]">{t.studentName}:</span>
                <span className="font-bold text-[#263445]">{paymentToDelete.studentName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">{t.studentId}:</span>
                <span className="font-mono font-semibold text-[#175B9A]">{paymentToDelete.studentId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">{t.month}:</span>
                <span className="font-semibold text-[#263445]">{paymentToDelete.month}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">{t.paidAmount}:</span>
                <span className="font-mono font-bold text-emerald-600">à§³ {paymentToDelete.paidAmount}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setPaymentToDelete(null)}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 transition"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-red-600 text-white hover:bg-red-700 transition flex items-center gap-2 shadow-md shadow-red-600/20"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{language === 'bn' ? 'à¦®à§à¦›à§‡ à¦«à§‡à¦²à¦¾ à¦¹à¦šà§à¦›à§‡...' : 'Deleting...'}</span>
                  </>
                ) : (
                  <span>{language === 'bn' ? 'à¦¨à¦¿à¦¶à§à¦šà¦¿à¦¤ à¦•à¦°à§à¦¨ (Delete)' : 'Confirm Delete'}</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Edit Payment Modal */}
      {editingPayment && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#E5EDF5]">
              <h3 className="text-lg font-bold text-[#263445]">
                {language === 'bn' ? 'পেমেন্ট রেকর্ড সম্পাদনা' : 'Edit Payment Record'}
              </h3>
              <button onClick={() => setEditingPayment(null)} className="p-1 rounded-lg text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdatePayment} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">{t.studentName}</label>
                <input
                  type="text"
                  disabled
                  value={`${editingPayment.studentName} (${editingPayment.studentId})`}
                  className="w-full px-3 py-2 bg-gray-50 border border-[#E5EDF5] rounded-xl text-sm text-gray-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">{t.month}</label>
                <input
                  type="text"
                  disabled
                  value={editingPayment.month}
                  className="w-full px-3 py-2 bg-gray-50 border border-[#E5EDF5] rounded-xl text-sm text-gray-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#263445] mb-1">{t.totalFee} (৳)</label>
                  <input
                    type="number"
                    required
                    value={editingPayment.totalFee}
                    onChange={(e) => setEditingPayment({ ...editingPayment, totalFee: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[#F0F7FF] border border-[#E5EDF5] rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#263445] mb-1">{t.paidAmount} (৳)</label>
                  <input
                    type="number"
                    required
                    value={editingPayment.paidAmount}
                    onChange={(e) => setEditingPayment({ ...editingPayment, paidAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[#F0F7FF] border border-[#E5EDF5] rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">{t.remarks}</label>
                <input
                  type="text"
                  value={editingPayment.remarks || ''}
                  onChange={(e) => setEditingPayment({ ...editingPayment, remarks: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F0F7FF] border border-[#E5EDF5] rounded-xl text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E5EDF5]">
                <button
                  type="button"
                  onClick={() => setEditingPayment(null)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#175B9A] text-white hover:bg-[#2688D8]"
                >
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Payment Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#263445] pb-4 border-b border-[#E5EDF5]">
              {language === 'bn' ? 'নতুন পেমেন্ট রেকর্ড যোগ করুন' : 'Add Payment Record'}
            </h3>

            <form onSubmit={handleAddPayment} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">{t.studentName} *</label>
                <select
                  required
                  value={selectedStudentId}
                  onChange={(e) => handleStudentSelect(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F0F7FF] border border-[#E5EDF5] rounded-xl text-sm"
                >
                  <option value="">{language === 'bn' ? 'শিক্ষার্থী নির্বাচন করুন' : 'Select Student'}</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.name} ({s.studentId} - {s.classGrade})</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">{t.month} *</label>
                <select
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F0F7FF] border border-[#E5EDF5] rounded-xl text-sm"
                >
                  {monthsList.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#263445] mb-1">{t.totalFee} (৳)</label>
                  <input
                    type="number"
                    required
                    value={totalFee}
                    onChange={(e) => setTotalFee(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#F0F7FF] border border-[#E5EDF5] rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#263445] mb-1">{t.paidAmount} (৳)</label>
                  <input
                    type="number"
                    required
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#F0F7FF] border border-[#E5EDF5] rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">{t.paymentMethod}</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F0F7FF] border border-[#E5EDF5] rounded-xl text-sm"
                >
                  <option value="Cash">Cash</option>
                  <option value="BKash">BKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">{t.remarks}</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional remarks"
                  className="w-full px-3 py-2 bg-[#F0F7FF] border border-[#E5EDF5] rounded-xl text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E5EDF5]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#175B9A] text-white hover:bg-[#2688D8]"
                >
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};