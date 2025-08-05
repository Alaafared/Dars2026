import React, { useState, useMemo } from 'react';
import { Plus, Search, CreditCard, Trash2, Receipt, Download, Loader2 } from 'lucide-react';
import { Student, Payment } from '../App';

interface PaymentsPageProps {
  students: Student[];
  payments: Payment[];
  loading: boolean;
  onAddPayment: (payment: Omit<Payment, 'id'>) => void;
  onDeletePayment: (id: string) => void;
  onUpdatePayment: (id: string, updates: Partial<Omit<Payment, 'id' | 'studentName' | 'grade' | 'type'>>) => void;
}

const PaymentsPage: React.FC<PaymentsPageProps> = ({ 
  students, 
  payments, 
  loading,
  onAddPayment, 
  onDeletePayment,
  onUpdatePayment
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedRecipient, setSelectedRecipient] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    grade: '',
    studentId: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    recipient: ''
  });

  // Edit form states
  const [editFormData, setEditFormData] = useState({
    grade: '',
    studentId: '',
    amount: '',
    date: '',
    recipient: ''
  });

  const grades = ['الأول', 'الثاني', 'الثالث'];
  const types = ['جدارات عام', 'تعليم مزدوج', 'معهد فني صناعي'];
  const recipients = ['أ.علاء', 'أ.إبراهيم'];

  // Get students for selected grade
  const availableStudents = useMemo(() => {
    return students.filter(student => 
      !formData.grade || student.grade === formData.grade
    );
  }, [students, formData.grade]);

  // Get students for selected grade in edit form
  const availableEditStudents = useMemo(() => {
    return students.filter(student => 
      !editFormData.grade || student.grade === editFormData.grade
    );
  }, [students, editFormData.grade]);

  // Filter payments
  const filteredPayments = useMemo(() => {
    let filtered = payments.filter(payment => {
      const matchesSearch = payment.studentName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesGrade = !selectedGrade || payment.grade === selectedGrade;
      const matchesType = !selectedType || payment.type === selectedType;
      const matchesRecipient = !selectedRecipient || payment.recipient === selectedRecipient;
      const matchesDate = !dateFilter || payment.date === dateFilter;
      
      return matchesSearch && matchesGrade && matchesType && matchesRecipient && matchesDate;
    });

    // Sort payments
    filtered.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'date':
          comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
          break;
        case 'studentName':
          comparison = a.studentName.localeCompare(b.studentName, 'ar');
          break;
        case 'amount':
          comparison = a.amount - b.amount;
          break;
        case 'recipient':
          comparison = a.recipient.localeCompare(b.recipient, 'ar');
          break;
        case 'grade':
          comparison = a.grade.localeCompare(b.grade, 'ar');
          break;
        case 'type':
          comparison = a.type.localeCompare(b.type, 'ar');
          break;
        default:
          comparison = 0;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [payments, searchQuery, selectedGrade, selectedType, selectedRecipient, dateFilter, sortBy, sortOrder]);

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const handleEdit = (payment: Payment) => {
    setEditingPayment(payment);
    const student = students.find(s => s.id === payment.studentId);
    setEditFormData({
      grade: student?.grade || '',
      studentId: payment.studentId,
      amount: payment.amount.toString(),
      date: payment.date,
      recipient: payment.recipient
    });
    setShowEditForm(true);
  };

  // Calculate statistics
  const totalPayments = filteredPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const alaaPayments = filteredPayments.filter(p => p.recipient === 'أ.علاء').reduce((sum, p) => sum + p.amount, 0);
  const ibrahimPayments = filteredPayments.filter(p => p.recipient === 'أ.إبراهيم').reduce((sum, p) => sum + p.amount, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    const selectedStudent = students.find(s => s.id === formData.studentId);
    if (!selectedStudent) {
      setSubmitting(false);
      return;
    }

    const result = await onAddPayment({
      studentId: formData.studentId,
      studentName: selectedStudent.name,
      amount: parseFloat(formData.amount),
      date: formData.date,
      recipient: formData.recipient,
      grade: selectedStudent.grade,
      type: selectedStudent.type
    });

    if (result?.success !== false) {
      setFormData({
        grade: '',
        studentId: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        recipient: ''
      });
      setShowAddForm(false);
    }
    
    setSubmitting(false);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;
    
    setSubmitting(true);
    
    const result = await onUpdatePayment(editingPayment.id, {
      studentId: editFormData.studentId,
      amount: parseFloat(editFormData.amount),
      date: editFormData.date,
      recipient: editFormData.recipient
    });
    
    if (result?.success !== false) {
      setShowEditForm(false);
      setEditingPayment(null);
    }
    
    setSubmitting(false);
  };

  const printPayments = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const html = `
      <html dir="rtl">
        <head>
          <title>تقرير المدفوعات</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
            th { background-color: #f2f2f2; }
            .header { text-align: center; margin-bottom: 20px; }
            .summary { margin-bottom: 20px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>تقرير المدفوعات</h1>
            <p>نظام إدارة الدروس - أ.علاء وأ.إبراهيم</p>
          </div>
          <div class="summary">
            <p><strong>إجمالي المدفوعات:</strong> ${totalPayments} ج.م</p>
            <p><strong>مدفوعات أ.علاء:</strong> ${alaaPayments} ج.م</p>
            <p><strong>مدفوعات أ.إبراهيم:</strong> ${ibrahimPayments} ج.م</p>
          </div>
          <table>
            <thead>
              <tr>
                <th>اسم الطالب</th>
                <th>الصف</th>
                <th>النوعية</th>
                <th>المبلغ</th>
                <th>التاريخ</th>
                <th>المستلم</th>
              </tr>
            </thead>
            <tbody>
              ${filteredPayments.map(payment => `
                <tr>
                  <td>${payment.studentName}</td>
                  <td>${payment.grade}</td>
                  <td>${payment.type}</td>
                  <td>${payment.amount} ج.م</td>
                  <td>${new Date(payment.date).toLocaleDateString('ar-EG')}</td>
                  <td>${payment.recipient}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  const exportPayments = () => {
    const csvContent = "data:text/csv;charset=utf-8," + 
      "اسم الطالب,الصف,النوعية,المبلغ,التاريخ,المستلم\n" +
      filteredPayments.map(payment => 
        `${payment.studentName},${payment.grade},${payment.type},${payment.amount},${payment.date},${payment.recipient}`
      ).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "payments.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <CreditCard className="h-6 w-6 text-blue-600" />
            </div>
            <div className="mr-4">
              <p className="text-sm font-medium text-gray-600">إجمالي المدفوعات</p>
              <p className="text-2xl font-bold text-gray-900">{totalPayments} ج.م</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <CreditCard className="h-6 w-6 text-green-600" />
            </div>
            <div className="mr-4">
              <p className="text-sm font-medium text-gray-600">مدفوعات أ.علاء</p>
              <p className="text-2xl font-bold text-gray-900">{alaaPayments} ج.م</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <CreditCard className="h-6 w-6 text-purple-600" />
            </div>
            <div className="mr-4">
              <p className="text-sm font-medium text-gray-600">مدفوعات أ.إبراهيم</p>
              <p className="text-2xl font-bold text-gray-900">{ibrahimPayments} ج.م</p>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 flex-1">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="البحث عن طالب..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Filters */}
            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">جميع الصفوف</option>
              {grades.map(grade => (
                <option key={grade} value={grade}>{grade}</option>
              ))}
            </select>

            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">جميع النوعيات</option>
              {types.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>

            <select
              value={selectedRecipient}
              onChange={(e) => setSelectedRecipient(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">جميع المستلمين</option>
              {recipients.map(recipient => (
                <option key={recipient} value={recipient}>{recipient}</option>
              ))}
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="date">ترتيب حسب التاريخ</option>
              <option value="studentName">ترتيب حسب الاسم</option>
              <option value="amount">ترتيب حسب المبلغ</option>
              <option value="recipient">ترتيب حسب المستلم</option>
              <option value="grade">ترتيب حسب الصف</option>
              <option value="type">ترتيب حسب النوعية</option>
            </select>

            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              title={sortOrder === 'asc' ? 'ترتيب تصاعدي' : 'ترتيب تنازلي'}
            >
              {sortOrder === 'asc' ? '↑' : '↓'}
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <button
              onClick={exportPayments}
              className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Download className="h-4 w-4 ml-2" />
              تصدير
            </button>
            <button
              onClick={printPayments}
              className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              <Receipt className="h-4 w-4 ml-2" />
              طباعة
            </button>
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4 ml-2" />
              إضافة دفعة
            </button>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-blue-600 ml-2" />
            <span className="text-gray-600">جاري تحميل المدفوعات...</span>
          </div>
        )}
        
        {!loading && (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th 
                  className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('studentName')}
                >
                  اسم الطالب
                  {sortBy === 'studentName' && (
                    <span className="mr-1">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                  )}
                </th>
                <th 
                  className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('grade')}
                >
                  الصف
                  {sortBy === 'grade' && (
                    <span className="mr-1">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                  )}
                </th>
                <th 
                  className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('type')}
                >
                  النوعية
                  {sortBy === 'type' && (
                    <span className="mr-1">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                  )}
                </th>
                <th 
                  className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('amount')}
                >
                  المبلغ
                  {sortBy === 'amount' && (
                    <span className="mr-1">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                  )}
                </th>
                <th 
                  className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('date')}
                >
                  تاريخ الدفع
                  {sortBy === 'date' && (
                    <span className="mr-1">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                  )}
                </th>
                <th 
                  className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('recipient')}
                >
                  المستلم
                  {sortBy === 'recipient' && (
                    <span className="mr-1">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                  )}
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  الإجراءات
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredPayments.map((payment) => (
                <tr key={payment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {payment.studentName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {payment.grade}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {payment.type}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                    {payment.amount} ج.م
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(payment.date).toLocaleDateString('ar-EG')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {payment.recipient}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(payment)}
                        className="text-blue-600 hover:text-blue-900"
                        title="تعديل"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => {
                          if (confirm('هل أنت متأكد من حذف هذه الدفعة؟')) {
                            onDeletePayment(payment.id);
                          }
                        }}
                        className="text-red-600 hover:text-red-900"
                        title="حذف"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </div>

      {/* Add Payment Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-medium text-gray-900 mb-4">إضافة دفعة جديدة</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <select
                value={formData.grade}
                onChange={(e) => setFormData({...formData, grade: e.target.value, studentId: ''})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">اختر الصف</option>
                {grades.map(grade => (
                  <option key={grade} value={grade}>{grade}</option>
                ))}
              </select>

              <select
                value={formData.studentId}
                onChange={(e) => setFormData({...formData, studentId: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
                disabled={!formData.grade}
              >
                <option value="">اختر الطالب</option>
                {availableStudents.map(student => (
                  <option key={student.id} value={student.id}>
                    {student.name} - {student.type}
                  </option>
                ))}
              </select>

              <input
                type="number"
                placeholder="قيمة الدفعة"
                value={formData.amount}
                onChange={(e) => setFormData({...formData, amount: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />

              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({...formData, date: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />

              <select
                value={formData.recipient}
                onChange={(e) => setFormData({...formData, recipient: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">اختر المستلم</option>
                {recipients.map(recipient => (
                  <option key={recipient} value={recipient}>{recipient}</option>
                ))}
              </select>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin ml-2" />
                      جاري الإضافة...
                    </>
                  ) : (
                    'إضافة'
                  )}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowAddForm(false)}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Payment Modal */}
      {showEditForm && editingPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-medium text-gray-900 mb-4">تعديل بيانات الدفعة</h3>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <select
                value={editFormData.grade}
                onChange={(e) => setEditFormData({...editFormData, grade: e.target.value, studentId: ''})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">اختر الصف</option>
                {grades.map(grade => (
                  <option key={grade} value={grade}>{grade}</option>
                ))}
              </select>

              <select
                value={editFormData.studentId}
                onChange={(e) => setEditFormData({...editFormData, studentId: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
                disabled={!editFormData.grade}
              >
                <option value="">اختر الطالب</option>
                {availableEditStudents.map(student => (
                  <option key={student.id} value={student.id}>
                    {student.name} - {student.type}
                  </option>
                ))}
              </select>

              <input
                type="number"
                placeholder="قيمة الدفعة"
                value={editFormData.amount}
                onChange={(e) => setEditFormData({...editFormData, amount: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />

              <input
                type="date"
                value={editFormData.date}
                onChange={(e) => setEditFormData({...editFormData, date: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />

              <select
                value={editFormData.recipient}
                onChange={(e) => setEditFormData({...editFormData, recipient: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">اختر المستلم</option>
                {recipients.map(recipient => (
                  <option key={recipient} value={recipient}>{recipient}</option>
                ))}
              </select>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin ml-2" />
                      جاري التحديث...
                    </>
                  ) : (
                    'حفظ التغييرات'
                  )}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setShowEditForm(false);
                    setEditingPayment(null);
                  }}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentsPage;