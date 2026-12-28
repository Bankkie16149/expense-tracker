import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { 
  ArrowUp, 
  ArrowDown, 
  Info, 
  MapPin, 
  UploadCloud,
  Loader2,
  Coffee,
  Store,
  Check,
  TrainFront,
  ArrowLeftRight,
  Route,
  Lock,
  Sparkles,
  Clock,
  ChevronDown,
  ChevronUp,
  RefreshCw
} from 'lucide-react';
import {
  TRANSIT_OPERATORS,
  TRANSIT_LINES,
  TRANSIT_INTERCHANGES,
  findTransitRoute,
  isCurrentPeakHour,
  formatTravelTime
} from '../data/transitData';
import ProUpgradeModal from '../components/ProUpgradeModal';
import FinTrackLoader from '../components/FinTrackLoader';
import { useNavigate } from 'react-router-dom';
import { fetchWithAuth } from '../utils/api';
import { useTransactions } from '../hooks/useTransactions';
import { useLanguage } from '../contexts/LanguageContext';
import { getCompanyAccess } from '../utils/companyFeatures';
import Swal from 'sweetalert2';
import { notifyUser } from '../utils/notifications';

const COFFEE_MENUS = [
  { id: 'espresso', label: 'เอสเพรซโซ่', en: 'Espresso' },
  { id: 'cappuccino', label: 'คาปูชิโน่', en: 'Cappuccino' },
  { id: 'latte', label: 'ลาเต้', en: 'Latte' },
  { id: 'mocha', label: 'มอคค่า', en: 'Mocha' },
  { id: 'americano', label: 'อเมริกาโน่', en: 'Americano' },
  { id: 'thaitea', label: 'ชาไทย', en: 'Thai Tea' },
  { id: 'greentea', label: 'ชาเขียว', en: 'Green Tea' },
];

const COFFEE_BRANDS = [
  { id: 'amazon', label: 'Amazon Cafe' },
  { id: 'punthai', label: 'Punthai Coffee' },
  { id: 'inthanin', label: 'Inthanin Coffee' },
  { id: 'onetotwo', label: '1:2' },
];

const AddTransaction = () => {
  const navigate = useNavigate();
  const { forecast, transactions, isLoading: isTxLoading } = useTransactions();
  const { t, language } = useLanguage();
  const [isExpense, setIsExpense] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [categories, setCategories] = useState({ expense: [], income: [] });
  const [isCoPayMode, setIsCoPayMode] = useState(false);
  const [amountError, setAmountError] = useState(false);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCoffeeMenu, setSelectedCoffeeMenu] = useState('');
  const [selectedCoffeeBrand, setSelectedCoffeeBrand] = useState('');
  const [transitFromLineId, setTransitFromLineId] = useState('');
  const [transitFromCode, setTransitFromCode] = useState('');
  const [transitToLineId, setTransitToLineId] = useState('');
  const [transitToCode, setTransitToCode] = useState('');
  const [isPeakHour, setIsPeakHour] = useState(() => isCurrentPeakHour());
  const [expandedTransitLegs, setExpandedTransitLegs] = useState({});
  const [transitCalculatedAt, setTransitCalculatedAt] = useState(() => new Date());
  const [showProModal, setShowProModal] = useState(false);
  const [transitNetwork, setTransitNetwork] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('fintrack_transit_network') || 'null');
      if (cached && cached.lines) return cached;
    } catch {}
    return {
      operators: TRANSIT_OPERATORS,
      lines: TRANSIT_LINES,
      fareRules: null,
      interchanges: TRANSIT_INTERCHANGES
    };
  });
  const [coPaySettings, setCoPaySettings] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('fintrack_system_settings') || '{}');
      return {
        coPayEnabled: cached.coPayEnabled !== undefined ? Boolean(cached.coPayEnabled) : true,
        coPayWarningText: cached.coPayWarningText || '',
        transitEnabled: cached.transitEnabled !== undefined ? Boolean(cached.transitEnabled) : true,
        transitFareMode: cached.transitFareMode === 'separate' ? 'separate' : 'combined'
      };
    } catch {
      return { coPayEnabled: true, coPayWarningText: '', transitEnabled: true, transitFareMode: 'combined' };
    }
  });
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const access = getCompanyAccess(user);
  const isPro = access.isEnterpriseUser ? access.canUseTransit : Boolean(user?.isPro || user?.isAdmin);
  const canUseCoPay = access.canUseCoPay;
  const canUseCoffee = access.canUseCoffee;
  const canUseTransit = access.canUseTransit;

  useEffect(() => {
    const syncSettings = () => {
      fetchWithAuth('/api/system-settings')
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data) {
            let cached = {};
            try { cached = JSON.parse(localStorage.getItem('fintrack_system_settings') || '{}'); } catch {}
            const next = {
              coPayEnabled: data.coPayEnabled !== undefined ? Boolean(data.coPayEnabled) : (cached.coPayEnabled !== undefined ? Boolean(cached.coPayEnabled) : true),
              coPayWarningText: data.coPayWarningText !== undefined ? (data.coPayWarningText || '') : (cached.coPayWarningText || ''),
              transitEnabled: data.transitEnabled !== undefined ? Boolean(data.transitEnabled) : (cached.transitEnabled !== undefined ? Boolean(cached.transitEnabled) : true),
              transitFareMode: data.transitFareMode !== undefined
                ? (data.transitFareMode === 'separate' ? 'separate' : 'combined')
                : (cached.transitFareMode === 'separate' ? 'separate' : 'combined')
            };
            setCoPaySettings(next);
            localStorage.setItem('fintrack_system_settings', JSON.stringify(next));
            if (!next.coPayEnabled) {
              setIsCoPayMode(false);
            }
            if (!next.transitEnabled) {
              setCategory(prev => (prev === 'ค่ารถไฟฟ้า' ? '' : prev));
              setTransitFromLineId('');
              setTransitFromCode('');
              setTransitToLineId('');
              setTransitToCode('');
            }
          }
        })
        .catch(() => {});
    };
    syncSettings();
    window.addEventListener('systemSettingsUpdated', syncSettings);
    return () => window.removeEventListener('systemSettingsUpdated', syncSettings);
  }, []);

  useEffect(() => {
    fetchWithAuth('/api/transit')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data && data.lines) {
          const next = {
            operators: Array.isArray(data.operators) && data.operators.length > 0 ? data.operators : TRANSIT_OPERATORS,
            lines: data.lines,
            fareRules: data.fareRules || null,
            interchanges: Array.isArray(data.interchanges) && data.interchanges.length > 0 ? data.interchanges : TRANSIT_INTERCHANGES
          };
          setTransitNetwork(next);
          localStorage.setItem('fintrack_transit_network', JSON.stringify(next));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchWithAuth('/api/categories')
      .then(res => res.json())
      .then(data => {
        const expList = Array.isArray(data?.expense) ? [...data.expense] : [];
        if (!expList.includes('ค่ากาแฟ')) {
          expList.push('ค่ากาแฟ');
        }
        if (!expList.includes('ค่ารถไฟฟ้า')) {
          expList.push('ค่ารถไฟฟ้า');
        }
        setCategories({
          expense: expList,
          income: Array.isArray(data?.income) ? data.income : []
        });
      })
      .catch(err => console.error('Error fetching categories:', err));
  }, []);
  const rawExpenseCategories = categories.expense.length > 0 ? categories.expense : ['อาหาร', 'ค่ากาแฟ', 'ค่ารถไฟฟ้า', 'เดินทาง', 'ที่พัก/บ้าน'];
  const allowTransitCategory = coPaySettings.transitEnabled && (!access.isEnterpriseUser || canUseTransit);
  const allowCoffeeCategory = !access.isEnterpriseUser || canUseCoffee;
  const expenseCategories = rawExpenseCategories.filter((cat) => {
    if (cat === 'ค่ารถไฟฟ้า' && !allowTransitCategory) return false;
    if ((cat === 'ค่ากาแฟ' || cat.toLowerCase() === 'coffee') && !allowCoffeeCategory) return false;
    return true;
  });
  const incomeCategories = categories.income;

  const isCoffeeCategory = isExpense && allowCoffeeCategory && (category === 'ค่ากาแฟ' || category.toLowerCase() === 'coffee');
  const isTransitCategory = isExpense && allowTransitCategory && category === 'ค่ารถไฟฟ้า';
  const isTransitLocked = isTransitCategory && isPro;

  const allTransitLines = Object.values(transitNetwork.lines || TRANSIT_LINES).flat();
  const fromTransitLine = allTransitLines.find(l => l.id === transitFromLineId) || null;
  const toTransitLine = allTransitLines.find(l => l.id === transitToLineId) || null;

  const transitRouteResult = (transitFromLineId && transitFromCode && transitToLineId && transitToCode)
    ? findTransitRoute(
        transitNetwork.lines || TRANSIT_LINES,
        transitNetwork.interchanges || TRANSIT_INTERCHANGES,
        transitNetwork.fareRules,
        transitFromLineId,
        transitFromCode,
        transitToLineId,
        transitToCode,
        isPeakHour,
        coPaySettings.transitFareMode
      )
    : null;

  useEffect(() => {
    setExpandedTransitLegs({});
    if (transitFromLineId && transitFromCode && transitToLineId && transitToCode) {
      setTransitCalculatedAt(new Date());
    }
  }, [transitFromLineId, transitFromCode, transitToLineId, transitToCode]);

  const formatClockTime = (dateObj, lang = 'th') => {
    if (!dateObj || isNaN(dateObj.getTime())) return '--:--';
    const hh = String(dateObj.getHours()).padStart(2, '0');
    const mm = String(dateObj.getMinutes()).padStart(2, '0');
    return lang === 'th' ? `${hh}:${mm} น.` : `${hh}:${mm}`;
  };

  const applyTransitRoute = (fLineId, fCode, tLineId, tCode) => {
    if (!fLineId || !fCode || !tLineId || !tCode) return;
    const route = findTransitRoute(
      transitNetwork.lines || TRANSIT_LINES,
      transitNetwork.interchanges || TRANSIT_INTERCHANGES,
      transitNetwork.fareRules,
      fLineId,
      fCode,
      tLineId,
      tCode,
      isPeakHour,
      coPaySettings.transitFareMode
    );
    if (!route) return;
    setAmount(String(route.totalFare));
    setAmountError(false);
    const firstLeg = route.legs[0];
    const lastLeg = route.legs[route.legs.length - 1];
    if (route.transferCount === 0 && firstLeg) {
      setDescription(`ค่ารถไฟฟ้า ${firstLeg.line.operator} ${firstLeg.line.shortTh} (${firstLeg.fromStation.name} → ${firstLeg.toStation.name})`);
    } else if (firstLeg && lastLeg) {
      setDescription(`ค่ารถไฟฟ้า ${firstLeg.fromStation.name} → ${lastLeg.toStation.name} (เปลี่ยนสาย ${route.transferCount} ครั้ง)`);
    }
  };

  const handleSwapTransitStations = () => {
    if (!transitFromLineId && !transitToLineId) return;
    const nextFromLine = transitToLineId;
    const nextFromCode = transitToCode;
    const nextToLine = transitFromLineId;
    const nextToCode = transitFromCode;
    setTransitFromLineId(nextFromLine);
    setTransitFromCode(nextFromCode);
    setTransitToLineId(nextToLine);
    setTransitToCode(nextToCode);
    if (nextFromLine && nextFromCode && nextToLine && nextToCode) {
      applyTransitRoute(nextFromLine, nextFromCode, nextToLine, nextToCode);
    }
  };

  const updateCoffeeDescription = (menuLabel, brandLabel) => {
    if (!menuLabel) return;
    if (brandLabel) {
      setDescription(`ค่า${menuLabel} (${brandLabel})`);
    } else {
      setDescription(`ค่า${menuLabel}`);
    }
  };

  const handleSelectCoffeeMenu = (menuLabel) => {
    if (selectedCoffeeMenu === menuLabel) {
      setSelectedCoffeeMenu('');
      setSelectedCoffeeBrand('');
      setDescription('');
    } else {
      setSelectedCoffeeMenu(menuLabel);
      updateCoffeeDescription(menuLabel, selectedCoffeeBrand);
    }
  };

  const handleSelectCoffeeBrand = (brandLabel) => {
    if (selectedCoffeeBrand === brandLabel) {
      setSelectedCoffeeBrand('');
      updateCoffeeDescription(selectedCoffeeMenu, '');
    } else {
      setSelectedCoffeeBrand(brandLabel);
      updateCoffeeDescription(selectedCoffeeMenu, brandLabel);
    }
  };

  const recentCategoriesList = React.useMemo(() => {
    const currentType = isExpense ? 'expense' : 'income';
    const typeTransactions = transactions.filter(t => (t.category?.type || t.type) === currentType);
    
    // Sort by date descending
    const sorted = [...typeTransactions].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    const uniqueCategories = [];
    const categoryAmounts = {};
    
    for (const t of sorted) {
      const catName = currentType === 'expense' 
        ? (t.category?.name || t.subtitle) 
        : t.subtitle;
        
      if (!catName) continue;
      
      if (!categoryAmounts[catName]) {
        categoryAmounts[catName] = t.amount;
        uniqueCategories.push(catName);
      }
      
      if (uniqueCategories.length >= 4) break;
    }
    
    return uniqueCategories.map(name => ({
      name,
      latestAmount: categoryAmounts[name]
    }));
  }, [transactions, isExpense]);

  const handleSave = async (e) => {
    e.preventDefault();

    if (isTransitLocked && !transitRouteResult) {
      Swal.fire({
        icon: 'warning',
        title: language === 'th' ? 'กรุณาเลือกสถานีรถไฟฟ้า' : 'Select Transit Stations',
        text: language === 'th' ? 'กรุณาเลือกสายและสถานีต้นทาง–ปลายทาง เพื่อคำนวณค่าโดยสารอัตโนมัติ' : 'Please select origin and destination stations to calculate the fare automatically.',
        confirmButtonColor: 'var(--primary-main)'
      });
      return;
    }
    
    const amountInput = isTransitLocked && transitRouteResult ? String(transitRouteResult.totalFare) : amount;
    const dateInput = document.querySelector('input[type="date"]').value;
    const categoryInput = category;
    const descriptionInput = description.trim();
    
    let parsedAmount = parseFloat(amountInput) || 0;
    
    let finalTitle = descriptionInput || (isExpense ? t('expense') : t('income'));

    if (isExpense && isCoPayMode && coPaySettings.coPayEnabled) {
      let govPays = parsedAmount * 0.6;
      if (govPays > 200) govPays = 200;
      parsedAmount = parsedAmount - govPays;
      finalTitle = finalTitle + ' (ไทยช่วยไทย)';
    }

    // Expense Limit Check
    if (isExpense) {
      const targetDate = new Date(dateInput);
      const targetMonth = targetDate.getMonth();
      const targetYear = targetDate.getFullYear();
      
      const monthTransactions = transactions.filter(t => {
        const d = new Date(t.date);
        return d.getMonth() === targetMonth && d.getFullYear() === targetYear;
      });
      
      const monthIncome = monthTransactions.filter(t => t.category?.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const monthExpense = monthTransactions.filter(t => t.category?.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
      const availableBalance = monthIncome - monthExpense;

      if (parsedAmount > availableBalance) {
        Swal.fire({
          icon: 'warning',
          title: 'ยอดเงินไม่เพียงพอ',
          text: `ไม่สามารถบันทึกรายจ่ายนี้ได้ เนื่องจากยอดคงเหลือในเดือนนี้มีเพียง ฿${availableBalance.toLocaleString()}`,
          confirmButtonColor: 'var(--primary-main)'
        });
        return; // stop execution
      }
    }

    setIsSaving(true);
    
    const payload = {
      title: finalTitle,
      subtitle: isExpense ? categoryInput : document.querySelector('select').value,
      categoryName: isExpense ? categoryInput : 'Income',
      type: isExpense ? 'expense' : 'income',
      amount: parsedAmount,
      date: dateInput,
      ...(isTransitLocked && transitRouteResult ? {
        transitMeta: {
          fromLineId: transitFromLineId,
          fromCode: transitFromCode,
          toLineId: transitToLineId,
          toCode: transitToCode
        },
        isCoPayMode: Boolean(isCoPayMode && coPaySettings.coPayEnabled)
      } : {})
    };

    try {
      const response = await fetchWithAuth('/api/transactions', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        // Add to local notifications
        try {
          const user = JSON.parse(localStorage.getItem('user'));
          if (user) {
            notifyUser(user, `ทำธุรกรรม ${payload.title} (฿${payload.amount.toLocaleString()}) สำเร็จ และส่งข้อมูลแจ้งเตือนไปยังอีเมลของคุณเรียบร้อยแล้ว`, 'transaction');
          }
        } catch(e) {
          console.error(e);
        }

        Swal.fire({
          icon: 'success',
          title: 'Success!',
          text: `${isExpense ? 'Expense' : 'Income'} saved successfully!`,
          confirmButtonColor: 'var(--primary-main)'
        });
        navigate('/dashboard');
      } else {
        throw new Error('Failed to save');
      }
    } catch (error) {
      console.error('Error saving transaction:', error);
      Swal.fire({
        icon: 'error',
        title: 'Oops...',
        text: 'Failed to save transaction',
        confirmButtonColor: 'var(--primary-main)'
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Layout>
      <div className="page-header">
        <h1>{t('addTransactionTitle')}</h1>
        <p>{t('addTransactionDesc')}</p>
      </div>

      <div className="main-grid">
        <div className="card form-card">
          <div className="tab-group">
            <button 
              className={`tab-btn ${isExpense ? 'active' : ''}`}
              onClick={() => { setIsExpense(true); setCategory(''); }}
              style={isExpense ? { color: 'var(--danger)', backgroundColor: 'rgba(239, 68, 68, 0.1)' } : {}}
            >
              <ArrowUp size={18} /> {t('expense')}
            </button>
            <button 
              className={`tab-btn ${!isExpense ? 'active' : ''}`}
              onClick={() => { setIsExpense(false); setCategory(''); }}
              style={!isExpense ? { color: 'var(--success)', backgroundColor: 'rgba(16, 185, 129, 0.1)' } : {}}
            >
              <ArrowDown size={18} /> {t('income')}
            </button>
          </div>

          <form onSubmit={handleSave}>
            <div className="amount-input-container">
              <span className="amount-label">{t('amount')}</span>
              <div className="amount-wrapper">
                <span className="currency-symbol">฿</span>
                <input 
                  type="text" 
                  inputMode="decimal"
                  className="amount-input" 
                  placeholder="0.00" 
                  autoFocus={!isTransitLocked}
                  readOnly={isTransitLocked}
                  style={{
                    color: isExpense ? 'var(--danger)' : 'var(--success)',
                    borderColor: amountError ? 'red' : undefined,
                    cursor: isTransitLocked ? 'not-allowed' : 'text',
                    opacity: isTransitLocked ? 0.85 : 1
                  }}
                  value={amount}
                  onChange={(e) => {
                    if (isTransitLocked) return;
                    const val = e.target.value;
                    if (val === '' || /^\d*\.?\d*$/.test(val)) {
                      setAmount(val);
                      setAmountError(false);
                    } else {
                      setAmountError(true);
                    }
                  }}
                />
              </div>
              {isTransitLocked && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                  <Lock size={12} />
                  <span>{language === 'th' ? 'คำนวณยอดอัตโนมัติตามสถานีรถไฟฟ้า (ไม่สามารถแก้ไขเองได้)' : 'Auto-calculated from selected stations (locked)'}</span>
                </div>
              )}
              {amountError && (
                <div style={{ color: 'red', fontSize: '0.85rem', marginTop: '0.5rem', textAlign: 'center' }}>
                  {language === 'th' ? 'ต้องการตัวเลขเท่านั้น' : 'Numbers only'}
                </div>
              )}
            </div>

            {isExpense && canUseCoPay && (
              <div
                style={{
                  margin: '1rem 0',
                  padding: '1rem',
                  background: !coPaySettings.coPayEnabled
                    ? 'var(--bg-body)'
                    : isCoPayMode
                      ? 'rgba(0, 168, 232, 0.05)'
                      : 'var(--bg-card)',
                  border: !coPaySettings.coPayEnabled
                    ? '1px dashed var(--border)'
                    : isCoPayMode
                      ? '1px solid rgba(0, 168, 232, 0.3)'
                      : '1px solid var(--border)',
                  borderRadius: '12px',
                  transition: 'all 0.3s',
                  opacity: !coPaySettings.coPayEnabled ? 0.78 : 1
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    cursor: coPaySettings.coPayEnabled ? 'pointer' : 'not-allowed'
                  }}
                  onClick={() => {
                    if (!coPaySettings.coPayEnabled) return;
                    setIsCoPayMode(!isCoPayMode);
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', minWidth: 0, flex: 1 }}>
                    <img
                      src="/thai-chuy-thai.png"
                      alt="Thai Chuy Thai"
                      style={{
                        width: '1.5em',
                        height: '1.5em',
                        objectFit: 'contain',
                        flexShrink: 0,
                        marginTop: '2px',
                        filter: !coPaySettings.coPayEnabled ? 'grayscale(100%)' : 'none'
                      }}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 600, color: !coPaySettings.coPayEnabled ? 'var(--text-muted)' : 'var(--text-main)', lineHeight: 1.35, wordBreak: 'break-word' }}>
                        {language === 'th' ? 'ใช้สิทธิ์โครงการไทยช่วยไทย (60/40)' : 'Use Thai Chuy Thai (60/40)'}
                      </div>
                      {(!coPaySettings.coPayEnabled || coPaySettings.coPayWarningText) && (
                        <div
                          style={{
                            fontSize: '0.76rem',
                            color: 'var(--danger)',
                            marginTop: '4px',
                            lineHeight: 1.4,
                            fontWeight: 500,
                            wordBreak: 'break-word'
                          }}
                        >
                          {coPaySettings.coPayWarningText ||
                            (language === 'th'
                              ? 'ฟังก์ชันไทยช่วยไทยปิดให้บริการชั่วคราวโดยผู้ดูแลระบบ'
                              : 'Thai Chuy Thai is temporarily disabled by Administrator')}
                        </div>
                      )}
                    </div>
                  </div>
                  <div
                    className={`toggle-switch ${isCoPayMode && coPaySettings.coPayEnabled ? 'active' : ''}`}
                    style={{
                      width: '40px',
                      height: '20px',
                      borderRadius: '10px',
                      background: isCoPayMode && coPaySettings.coPayEnabled ? 'var(--primary-main)' : 'var(--text-muted)',
                      position: 'relative',
                      transition: 'background 0.3s',
                      flexShrink: 0,
                      opacity: coPaySettings.coPayEnabled ? 1 : 0.45
                    }}
                  >
                    <div
                      style={{
                        width: '16px',
                        height: '16px',
                        borderRadius: '50%',
                        background: 'white',
                        position: 'absolute',
                        top: '2px',
                        left: isCoPayMode && coPaySettings.coPayEnabled ? '22px' : '2px',
                        transition: 'left 0.3s'
                      }}
                    />
                  </div>
                </div>
                
                {isCoPayMode && coPaySettings.coPayEnabled && (
                  <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px dashed var(--border)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{language === 'th' ? 'รัฐจ่าย (60%)' : 'Gov Pays'}</div>
                      <div style={{ fontWeight: 600, color: 'var(--primary-main)' }}>
                        ฿{Math.min((parseFloat(amount) || 0) * 0.6, 200).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{language === 'th' ? 'คุณจ่าย (40%)' : 'You Pay'}</div>
                      <div style={{ fontWeight: 600, color: 'var(--danger)', fontSize: '1.1rem' }}>
                        ฿{((parseFloat(amount) || 0) - Math.min((parseFloat(amount) || 0) * 0.6, 200)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {!isExpense && canUseCoPay && (
              <div style={{ margin: '1rem 0', padding: '1rem', border: '1px solid transparent', visibility: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '1.5em', height: '1.5em' }}></div>
                    <span style={{ fontWeight: 600 }}>{language === 'th' ? 'ใช้สิทธิ์โครงการไทยช่วยไทย (60/40)' : 'Use Thai Chuy Thai (60/40)'}</span>
                  </div>
                  <div style={{ width: '40px', height: '20px' }}></div>
                </div>
              </div>
            )}

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">{t('date')}</label>
                <input type="date" className="form-control" required />
              </div>
              <div className="form-group">
                <label className="form-label">{isExpense ? t('category') : t('source')}</label>
                <select 
                  className="form-control" 
                  required 
                  value={category} 
                  onChange={(e) => {
                    const val = e.target.value;
                    setCategory(val);
                    if (val !== 'ค่ากาแฟ' && val.toLowerCase() !== 'coffee') {
                      setSelectedCoffeeMenu('');
                      setSelectedCoffeeBrand('');
                    }
                    if (val !== 'ค่ารถไฟฟ้า') {
                      setTransitFromLineId('');
                      setTransitFromCode('');
                      setTransitToLineId('');
                      setTransitToCode('');
                    } else if (isPro && coPaySettings.transitEnabled) {
                      setAmount('');
                      setDescription('');
                    }
                  }}
                >
                  <option value="">{isExpense ? t('selectCategory') : t('selectSource')}</option>
                  {isExpense ? expenseCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  )) : (
                    <>
                      <option value="ธนาคารกสิกรไทย">ธนาคารกสิกรไทย (KBank)</option>
                      <option value="ธนาคารกรุงไทย">ธนาคารกรุงไทย (KTB)</option>
                      <option value="ธนาคารไทยพาณิชย์">ธนาคารไทยพาณิชย์ (SCB)</option>
                      <option value="เงินสด">เงินสด (Cash)</option>
                      <option value="อื่นๆ">อื่นๆ (Other)</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            {/* Interactive Step-by-Step Coffee Menu & Brand Selector */}
            {isCoffeeCategory && (
              <div className="coffee-selector-box">
                <div className="coffee-step-section">
                  <div className="coffee-step-header">
                    <Coffee size={16} style={{ color: 'var(--accent)' }} />
                    <span>{language === 'th' ? '1. เลือกเมนูเครื่องดื่ม' : '1. Select Drink Menu'}</span>
                  </div>
                  <div className="coffee-chips-grid">
                    {COFFEE_MENUS.map((item) => {
                      const isSelected = selectedCoffeeMenu === item.label;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`coffee-chip-btn ${isSelected ? 'active' : ''}`}
                          onClick={() => handleSelectCoffeeMenu(item.label)}
                        >
                          <span>{language === 'th' ? item.label : item.en}</span>
                          {isSelected && <Check size={14} style={{ marginLeft: '2px' }} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedCoffeeMenu && (
                  <div className="coffee-step-section coffee-brand-step">
                    <div className="coffee-step-header">
                      <Store size={16} style={{ color: 'var(--primary-main)' }} />
                      <span>
                        {language === 'th'
                          ? `2. เลือกแบรนด์สำหรับ "${selectedCoffeeMenu}"`
                          : `2. Select Brand for "${selectedCoffeeMenu}"`}
                      </span>
                    </div>
                    <div className="coffee-chips-grid">
                      {COFFEE_BRANDS.map((brand) => {
                        const isSelected = selectedCoffeeBrand === brand.label;
                        return (
                          <button
                            key={brand.id}
                            type="button"
                            className={`coffee-brand-btn ${isSelected ? 'active' : ''}`}
                            onClick={() => handleSelectCoffeeBrand(brand.label)}
                          >
                            <span>{brand.label}</span>
                            {isSelected && <Check size={14} style={{ marginLeft: '2px' }} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Interactive Multi-Line BTS / MRT Transit Fare Calculator (PRO / Admin Feature) */}
            {isTransitCategory && !isPro && (
              <div className="coffee-selector-box">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', minWidth: 0, flex: 1 }}>
                    <Lock size={18} style={{ color: 'var(--primary-main)', flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-main)' }}>
                        {language === 'th' ? 'คำนวณค่ารถไฟฟ้าอัตโนมัติ (เฉพาะสมาชิก PRO)' : 'Auto BTS / MRT Fare Calculator (PRO Only)'}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {language === 'th'
                          ? 'อัปเกรดเป็น PRO เพื่อเลือกสาย เปลี่ยนสายอัตโนมัติ และคำนวณค่าโดยสาร BTS/MRT ทันที (หรือกรอกยอดเงินเองด้านบนได้)'
                          : 'Upgrade to PRO for automatic single & multi-line BTS/MRT fare calculation, or enter the amount manually above.'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setShowProModal(true)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', fontSize: '0.84rem', flexShrink: 0 }}
                  >
                    <Sparkles size={15} />
                    <span>{language === 'th' ? 'อัปเกรด PRO' : 'Upgrade PRO'}</span>
                  </button>
                </div>
              </div>
            )}

            {isTransitCategory && isPro && (
              <div className="coffee-selector-box">
                <div className="coffee-step-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <TrainFront size={16} style={{ color: 'var(--primary-main)' }} />
                    <span>{language === 'th' ? 'คำนวณค่ารถไฟฟ้า BTS / MRT (รองรับเปลี่ยนสายอัตโนมัติ)' : 'BTS / MRT Fare Calculator (Multi-Line Transfers)'}</span>
                  </div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: 'rgba(0, 168, 232, 0.12)', color: 'var(--primary-main)' }}>
                    PRO
                  </span>
                </div>

                {/* Step 1: Origin Line + Station */}
                <div className="coffee-step-section">
                  <div className="coffee-step-header">
                    <Route size={15} style={{ color: 'var(--primary-main)' }} />
                    <span>{language === 'th' ? '1. เลือกต้นทาง (สายรถไฟฟ้า & สถานี)' : '1. Origin (Line & Station)'}</span>
                  </div>
                  <div className="transit-pair-grid">
                    <select
                      className="form-control"
                      value={transitFromLineId}
                      onChange={(e) => {
                        const nextLineId = e.target.value;
                        setTransitFromLineId(nextLineId);
                        setTransitFromCode('');
                        // Default destination line to same line for fast 1-line trips if not chosen yet
                        if (!transitToLineId && nextLineId) {
                          setTransitToLineId(nextLineId);
                        }
                      }}
                    >
                      <option value="">{language === 'th' ? '-- เลือกสายต้นทาง --' : '-- Origin Line --'}</option>
                      {(transitNetwork.operators || TRANSIT_OPERATORS).map((op) => (
                        <optgroup key={`from-op-${op.id}`} label={op.label}>
                          {(transitNetwork.lines?.[op.id] || []).map((line) => (
                            <option key={`from-line-${line.id}`} value={line.id}>
                              {line.operator} {language === 'th' ? line.nameTh : line.nameEn}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>

                    <select
                      className="form-control"
                      value={transitFromCode}
                      disabled={!fromTransitLine}
                      onChange={(e) => {
                        const nextFrom = e.target.value;
                        setTransitFromCode(nextFrom);
                        if (transitFromLineId && nextFrom && transitToLineId && transitToCode) {
                          applyTransitRoute(transitFromLineId, nextFrom, transitToLineId, transitToCode);
                        }
                      }}
                    >
                      <option value="">{language === 'th' ? '-- เลือกสถานีต้นทาง --' : '-- Origin Station --'}</option>
                      {(fromTransitLine?.stations || []).map((st) => (
                        <option key={`from-st-${st.code}`} value={st.code}>
                          {st.code} - {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Swap Origin <-> Destination */}
                <div style={{ display: 'flex', justifyContent: 'center', margin: '-0.25rem 0' }}>
                  <button
                    type="button"
                    className="transit-swap-inline-btn"
                    onClick={handleSwapTransitStations}
                    disabled={!transitFromLineId && !transitToLineId}
                    title={language === 'th' ? 'สลับต้นทาง-ปลายทาง' : 'Swap origin & destination'}
                  >
                    <ArrowLeftRight size={14} />
                    <span>{language === 'th' ? 'สลับต้นทาง – ปลายทาง' : 'Swap Origin & Destination'}</span>
                  </button>
                </div>

                {/* Step 2: Destination Line + Station */}
                <div className="coffee-step-section">
                  <div className="coffee-step-header">
                    <MapPin size={15} style={{ color: 'var(--primary-main)' }} />
                    <span>{language === 'th' ? '2. เลือกปลายทาง (สายเดิม หรือ ข้ามไปสายอื่นได้)' : '2. Destination (Same Line or Transfer)'}</span>
                  </div>
                  <div className="transit-pair-grid">
                    <select
                      className="form-control"
                      value={transitToLineId}
                      onChange={(e) => {
                        const nextLineId = e.target.value;
                        setTransitToLineId(nextLineId);
                        setTransitToCode('');
                      }}
                    >
                      <option value="">{language === 'th' ? '-- เลือกสายปลายทาง --' : '-- Destination Line --'}</option>
                      {(transitNetwork.operators || TRANSIT_OPERATORS).map((op) => (
                        <optgroup key={`to-op-${op.id}`} label={op.label}>
                          {(transitNetwork.lines?.[op.id] || []).map((line) => (
                            <option key={`to-line-${line.id}`} value={line.id}>
                              {line.operator} {language === 'th' ? line.nameTh : line.nameEn}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>

                    <select
                      className="form-control"
                      value={transitToCode}
                      disabled={!toTransitLine}
                      onChange={(e) => {
                        const nextTo = e.target.value;
                        setTransitToCode(nextTo);
                        if (transitFromLineId && transitFromCode && transitToLineId && nextTo) {
                          applyTransitRoute(transitFromLineId, transitFromCode, transitToLineId, nextTo);
                        }
                      }}
                    >
                      <option value="">{language === 'th' ? '-- เลือกสถานีปลายทาง --' : '-- Destination Station --'}</option>
                      {(toTransitLine?.stations || []).map((st) => (
                        <option key={`to-st-${st.code}`} value={st.code}>
                          {st.code} - {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Route Breakdown & Auto Fare + Travel Time Summary */}
                {transitRouteResult && (
                  <div className="transit-route-card">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)' }}>
                        <Clock size={14} style={{ color: 'var(--primary-main)' }} />
                        <span>
                          {language === 'th' ? 'เวลาเดินทางโดยประมาณ:' : 'Est. Travel Time:'}{' '}
                          <strong style={{ color: 'var(--primary-main)' }}>
                            {formatTravelTime(transitRouteResult.estimatedMinutes, language)}
                          </strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        className="transit-peak-toggle"
                        onClick={() => setIsPeakHour(!isPeakHour)}
                        title={language === 'th' ? 'สลับโหมดเวลารอขบวน (เวลาปกติ 4 นาที / เร่งด่วน 2.5 นาที)' : 'Toggle Peak / Off-Peak wait time'}
                      >
                        <span>
                          {isPeakHour
                            ? (language === 'th' ? 'ชั่วโมงเร่งด่วน (รอ 2.5 นาที)' : 'Peak Hour (2.5m wait)')
                            : (language === 'th' ? 'เวลาปกติ (รอ 4 นาที)' : 'Off-Peak (4m wait)')}
                        </span>
                      </button>
                    </div>

                    <div className="transit-route-legs">
                      {transitRouteResult.legs.map((leg, idx) => {
                        const legStations = Array.isArray(leg.stations) ? leg.stations : [];
                        const isExpanded = Boolean(expandedTransitLegs[idx]);
                        const canExpand = legStations.length > 1;
                        return (
                        <React.Fragment key={`leg-${idx}`}>
                          <div className="transit-leg-item" style={{ flexDirection: 'column', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', width: '100%' }}>
                              <span
                                style={{
                                  width: '10px',
                                  height: '10px',
                                  borderRadius: '50%',
                                  background: leg.line.color,
                                  flexShrink: 0,
                                  marginTop: '5px'
                                }}
                              />
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                                  <div style={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-main)' }}>
                                    {leg.line.operator} {leg.line.shortTh}
                                    <span style={{ color: 'var(--text-muted)', fontWeight: 500, marginLeft: '6px' }}>
                                      ({leg.stops} {language === 'th' ? 'สถานี' : 'stops'} • {formatTravelTime(leg.rideMinutes, language)})
                                    </span>
                                  </div>
                                  {canExpand && (
                                    <button
                                      type="button"
                                      className="transit-stations-toggle-btn"
                                      onClick={() =>
                                        setExpandedTransitLegs((prev) => ({
                                          ...prev,
                                          [idx]: !prev[idx],
                                        }))
                                      }
                                    >
                                      <span>
                                        {isExpanded
                                          ? (language === 'th' ? 'ซ่อนสถานี' : 'Hide stops')
                                          : (language === 'th'
                                              ? `ดูสถานีที่ผ่าน (${legStations.length} สถานี)`
                                              : `View stops (${legStations.length})`)}
                                      </span>
                                      {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                    </button>
                                  )}
                                </div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                  {leg.fromStation.name} ({leg.fromStation.code}) → {leg.toStation.name} ({leg.toStation.code})
                                </div>
                              </div>
                            </div>

                            {canExpand && isExpanded && (
                              <div
                                className="transit-station-timeline"
                                style={{ '--transit-line-color': leg.line.color }}
                              >
                                {legStations.map((st, sIdx) => {
                                  const isFirst = sIdx === 0;
                                  const isLast = sIdx === legStations.length - 1;
                                  const isEndpoint = isFirst || isLast;
                                  return (
                                    <div key={`${leg.line.id}-${st.code}-${sIdx}`} className="transit-timeline-stop">
                                      <span
                                        className={`transit-timeline-dot ${isEndpoint ? 'endpoint' : 'mid'}`}
                                        aria-hidden="true"
                                      />
                                      <span className="transit-timeline-code">{st.code}</span>
                                      <span className={`transit-timeline-name ${isEndpoint ? 'endpoint' : ''}`}>
                                        {st.name}
                                      </span>
                                      {isFirst && idx === 0 && (
                                        <span className="transit-timeline-tag">
                                          {language === 'th' ? 'ต้นทาง' : 'Origin'}
                                        </span>
                                      )}
                                      {isLast && idx === transitRouteResult.legs.length - 1 && (
                                        <span className="transit-timeline-tag">
                                          {language === 'th' ? 'ปลายทาง' : 'Destination'}
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {leg.transferAfter && (
                            <div className="transit-transfer-pill">
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                                  {language === 'th' ? 'เปลี่ยนสาย:' : 'Transfer:'} {leg.transferAfter.fromStation.name} ({leg.transferAfter.fromStation.code}) ↔ {leg.transferAfter.toStation.name} ({leg.transferAfter.toStation.code})
                                </span>
                                <span
                                  style={{
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    padding: '1px 7px',
                                    borderRadius: '999px',
                                    background: leg.transferAfter.transferType === 'same_system' ? 'rgba(34, 197, 94, 0.14)' : 'rgba(0, 168, 232, 0.12)',
                                    color: leg.transferAfter.transferType === 'same_system' ? '#16a34a' : 'var(--primary-main)'
                                  }}
                                >
                                  {leg.transferAfter.transferType === 'same_system'
                                    ? (language === 'th' ? 'ไม่ต้องแตะบัตรออก' : 'Same-system')
                                    : (language === 'th' ? 'ข้ามระบบ' : 'Cross-system')}
                                </span>
                                {leg.transferAfter.transferMinutes && (
                                  <span
                                    style={{
                                      fontSize: '0.7rem',
                                      fontWeight: 600,
                                      padding: '1px 7px',
                                      borderRadius: '999px',
                                      background: 'var(--bg-body)',
                                      border: '1px solid var(--border)',
                                      color: 'var(--text-muted)'
                                    }}
                                  >
                                    +{leg.transferAfter.transferMinutes} {language === 'th' ? 'นาที' : 'min'}
                                  </span>
                                )}
                              </div>
                              {leg.transferAfter.walkingNote && (
                                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                  {leg.transferAfter.walkingNote}
                                </div>
                              )}
                            </div>
                          )}
                        </React.Fragment>
                        );
                      })}
                    </div>

                    {(() => {
                      const departAt = transitCalculatedAt || new Date();
                      const arriveAt = new Date(departAt.getTime() + (transitRouteResult.estimatedMinutes || 0) * 60000);
                      const isNextDay =
                        arriveAt.getDate() !== departAt.getDate() ||
                        arriveAt.getMonth() !== departAt.getMonth() ||
                        arriveAt.getFullYear() !== departAt.getFullYear();
                      return (
                        <div className="transit-eta-bar">
                          <div className="transit-eta-times">
                            <span>
                              {language === 'th' ? 'ออกเดินทาง' : 'Depart'}{' '}
                              <strong>{formatClockTime(departAt, language)}</strong>
                            </span>
                            <span style={{ color: 'var(--text-muted)' }}>→</span>
                            <span>
                              {language === 'th' ? 'ถึงประมาณ' : 'Est. arrival'}{' '}
                              <strong style={{ color: 'var(--primary-main)' }}>
                                {formatClockTime(arriveAt, language)}
                              </strong>
                              {isNextDay && (
                                <span style={{ marginLeft: '4px', fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                                  ({language === 'th' ? '+1 วัน' : '+1d'})
                                </span>
                              )}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="transit-eta-refresh-btn"
                            onClick={() => setTransitCalculatedAt(new Date())}
                            title={language === 'th' ? 'อัปเดตเป็นเวลาปัจจุบัน' : 'Refresh to current time'}
                            aria-label={language === 'th' ? 'อัปเดตเป็นเวลาปัจจุบัน' : 'Refresh time'}
                          >
                            <RefreshCw size={13} />
                          </button>
                        </div>
                      );
                    })()}

                    <div className="transit-summary-bar">
                      <div className="transit-summary-info" style={{ flexWrap: 'wrap' }}>
                        <span>
                          {language === 'th'
                            ? `รวม ${transitRouteResult.totalStops} สถานี`
                            : `Total ${transitRouteResult.totalStops} stops`}
                          {transitRouteResult.transferCount > 0 && (
                            ` • ${language === 'th' ? `เปลี่ยนสาย ${transitRouteResult.transferCount} ครั้ง` : `${transitRouteResult.transferCount} transfer(s)`}`
                          )}
                          {` • ${formatTravelTime(transitRouteResult.estimatedMinutes, language)}`}
                        </span>
                        {transitRouteResult.billingSegments.length > 1 ? (
                          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                            ({transitRouteResult.billingSegments.map(s => `${s.operator} ฿${s.fare}`).join(' + ')})
                          </span>
                        ) : transitRouteResult.transferCount > 0 && transitRouteResult.fareMode === 'combined' && (
                          <span style={{ fontSize: '0.74rem', color: 'var(--primary-main)', fontWeight: 600 }}>
                            ({language === 'th' ? 'คิดรวมทั้งทริป ตัน ฿45' : 'Combined cap ฿45'})
                          </span>
                        )}
                      </div>
                      <div className="transit-summary-fare">
                        {language === 'th' ? 'ยอดรวม: ' : 'Total Fare: '}
                        <strong>฿{transitRouteResult.totalFare.toLocaleString()}</strong>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="form-group">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <label className="form-label" style={{ marginBottom: 0 }}>{t('description')}</label>
                {isTransitLocked && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    <Lock size={11} />
                    {language === 'th' ? 'สร้างอัตโนมัติ (แก้ไขไม่ได้)' : 'Auto-generated (locked)'}
                  </span>
                )}
              </div>
              <textarea 
                className="form-control" 
                rows="3" 
                value={description}
                readOnly={isTransitLocked}
                style={isTransitLocked ? { backgroundColor: 'var(--bg-body)', cursor: 'not-allowed', color: 'var(--text-muted)' } : {}}
                onChange={(e) => {
                  if (isTransitLocked) return;
                  setDescription(e.target.value);
                }}
                placeholder={isExpense ? t('descriptionPlaceholderExpense') : t('descriptionPlaceholderIncome')}
              ></textarea>
            </div>

            <div className="form-actions-row">
              <button type="button" className="btn btn-outline" onClick={() => navigate('/dashboard')}>{t('cancel')}</button>
              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ 
                  padding: '12px 32px',
                  background: isExpense ? 'var(--primary-dark)' : 'var(--success)'
                }} 
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <Loader2 size={18} className="animate-spin" style={{ marginRight: '8px' }} />
                    {t('saving')}
                  </>
                ) : t('save')}
              </button>
            </div>
          </form>
        </div>

        <div className="sidebar-aside">
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="flex justify-between items-center mb-4">
              <h3 style={{ fontSize: '1rem' }}>{t('dailyBudget')}</h3>
              <Info size={16} className="text-muted" />
            </div>
            <div className="flex justify-between items-end mb-2">
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{t('forecastFromHistory')}</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--success)', display: 'inline-flex', alignItems: 'center', minHeight: '2rem' }}>
                  {isTxLoading ? <FinTrackLoader variant="inline" size={20} color="var(--success)" /> : `฿${forecast?.predictedDailyExpense?.toLocaleString() || 0}`}
                </div>
              </div>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px' }}>
              {t('aiAnalysisNote')}
            </p>
          </div>

          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', marginBottom: '1rem' }}>
              <MapPin size={16} style={{ color: 'var(--accent)', marginRight: '8px', verticalAlign: 'middle' }} />
              {t('recentCategories')}
            </h3>
            <div className="category-chips">
              {isTxLoading ? (
                <FinTrackLoader variant="section" size={28} showColdStartHint={false} style={{ padding: '1.25rem 0.5rem' }} />
              ) : recentCategoriesList.length > 0 ? (
                recentCategoriesList.map((cat, idx) => (
                  <div 
                    key={idx} 
                    className="category-chip" 
                    onClick={() => setCategory(cat.name)}
                    style={{
                      display: 'inline-flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      padding: '8px 16px',
                      background: category === cat.name ? 'rgba(0, 168, 232, 0.1)' : 'white',
                      border: category === cat.name ? '1px solid var(--accent)' : '1px solid var(--border)',
                      borderRadius: '12px',
                      marginRight: '8px',
                      marginBottom: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <div style={{ fontWeight: '600', color: category === cat.name ? 'var(--primary-dark)' : 'inherit' }}>
                      {cat.name}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      ล่าสุด: ฿{cat.latestAmount?.toLocaleString()}
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  ไม่มีประวัติการทำรายการล่าสุด
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .form-card { 
          max-width: 800px; 
          margin: 0 auto; 
          display: flex;
          flex-direction: column;
        }
        .tab-group {
          display: flex;
          background: #f1f5f9;
          padding: 6px;
          border-radius: 12px;
          margin-bottom: 2.5rem;
        }
        .tab-btn {
          flex: 1 1 0;
          padding: 12px;
          border: none;
          background: transparent;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          color: var(--text-muted);
          font-family: inherit;
        }
        .tab-btn.active {
          box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
        }
        .amount-input-container { text-align: center; margin-bottom: 3rem; }
        .amount-label {
          font-size: 0.85rem;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: var(--text-muted);
          margin-bottom: 1rem;
          display: block;
        }
        .amount-wrapper { display: inline-flex; align-items: center; gap: 12px; max-width: 100%; }
        .currency-symbol { font-size: 2.5rem; font-family: 'Outfit'; color: var(--text-muted); }
        .amount-input {
          border: none;
          background: transparent;
          font-size: 4rem;
          font-family: 'Outfit';
          font-weight: 700;
          width: 100%;
          max-width: 250px;
          text-align: left;
          color: var(--primary-dark);
          border-bottom: 2px solid transparent;
          transition: border-color 0.2s ease;
        }
        .amount-input:focus { outline: none; border-bottom-color: var(--accent); }
        .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
        .receipt-upload {
          border: 2px dashed var(--border);
          border-radius: 16px;
          padding: 2.5rem;
          text-align: center;
          cursor: pointer;
          transition: all 0.2s ease;
          background: #fafafa;
        }
        .receipt-upload:hover { border-color: var(--accent); background: rgba(0, 168, 232, 0.02); }
        .upload-icon {
          width: 48px;
          height: 48px;
          background: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 1rem;
          box-shadow: var(--shadow-sm);
          color: var(--text-muted);
        }
        .category-chip:hover { border-color: var(--accent); }
        .coffee-selector-box {
          margin: 0.75rem 0 1.25rem;
          padding: 1rem 1.15rem;
          border-radius: 12px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          gap: 1rem;
          animation: coffeeSlideIn 0.25s ease-out;
        }
        @keyframes coffeeSlideIn {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .coffee-step-section {
          display: flex;
          flex-direction: column;
          gap: 0.65rem;
        }
        .coffee-brand-step {
          padding-top: 0.85rem;
          border-top: 1px dashed var(--border);
          animation: coffeeSlideIn 0.22s ease-out;
        }
        .coffee-step-header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.88rem;
          font-weight: 600;
          color: var(--text-main);
        }
        .coffee-chips-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
        }
        .coffee-chip-btn, .coffee-brand-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 8px 14px;
          min-height: 38px;
          border-radius: 10px;
          border: 1px solid var(--border);
          background: var(--bg-card);
          color: var(--text-main);
          font-size: 0.85rem;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          transition: all 0.18s ease;
          user-select: none;
        }
        .coffee-chip-btn:hover, .coffee-brand-btn:hover {
          border-color: var(--accent);
        }
        .coffee-chip-btn.active, .coffee-brand-btn.active {
          background: rgba(0, 168, 232, 0.1);
          border-color: var(--accent);
          color: var(--primary-dark);
        }
        .transit-pair-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          gap: 0.6rem;
        }
        .transit-swap-inline-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 5px 12px;
          border-radius: 999px;
          border: 1px solid var(--border);
          background: var(--bg-body);
          color: var(--text-muted);
          font-size: 0.78rem;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          transition: all 0.18s ease;
        }
        .transit-swap-inline-btn:hover:not(:disabled) {
          border-color: var(--accent);
          color: var(--primary-main);
        }
        .transit-swap-inline-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
        .transit-peak-toggle {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 10px;
          border-radius: 999px;
          border: 1px solid var(--border);
          background: var(--bg-body);
          color: var(--text-muted);
          font-size: 0.74rem;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          transition: all 0.18s ease;
        }
        .transit-peak-toggle:hover {
          border-color: var(--accent);
          color: var(--primary-main);
        }
        .transit-eta-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 0.5rem 0.75rem;
          border-radius: 10px;
          background: var(--bg-body);
          border: 1px solid var(--border);
          font-size: 0.8rem;
          color: var(--text-muted);
        }
        .transit-eta-times {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
        }
        .transit-eta-times strong {
          color: var(--text-main);
          font-weight: 700;
        }
        .transit-eta-refresh-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 26px;
          height: 26px;
          border-radius: 50%;
          border: 1px solid var(--border);
          background: var(--bg-card);
          color: var(--text-muted);
          cursor: pointer;
          flex-shrink: 0;
          transition: all 0.15s ease;
        }
        .transit-eta-refresh-btn:hover {
          color: var(--primary-main);
          border-color: var(--primary-main);
        }
        .transit-route-card {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          padding-top: 0.75rem;
          border-top: 1px dashed var(--border);
        }
        .transit-route-legs {
          display: flex;
          flex-direction: column;
          gap: 0.55rem;
        }
        .transit-leg-item {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          padding: 0.5rem 0.75rem;
          border-radius: 10px;
          background: var(--bg-body);
          border: 1px solid var(--border);
        }
        .transit-stations-toggle-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 3px 9px;
          border-radius: 999px;
          border: 1px solid var(--border);
          background: var(--bg-card);
          color: var(--primary-main);
          font-size: 0.72rem;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          transition: all 0.15s ease;
          white-space: nowrap;
        }
        .transit-stations-toggle-btn:hover {
          border-color: var(--primary-main);
          background: var(--bg-hover);
        }
        .transit-station-timeline {
          position: relative;
          margin: 2px 0 2px 4px;
          padding: 6px 0 4px 18px;
          border-left: 2px solid var(--transit-line-color, var(--primary-main));
          display: flex;
          flex-direction: column;
          gap: 8px;
          width: 100%;
          box-sizing: border-box;
        }
        .transit-timeline-stop {
          position: relative;
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
          line-height: 1.35;
        }
        .transit-timeline-dot {
          position: absolute;
          left: -24px;
          top: 50%;
          transform: translateY(-50%);
          border-radius: 50%;
          box-sizing: border-box;
        }
        .transit-timeline-dot.endpoint {
          width: 10px;
          height: 10px;
          left: -24px;
          background: var(--transit-line-color, var(--primary-main));
          border: 2px solid var(--bg-card);
          box-shadow: 0 0 0 1.5px var(--transit-line-color, var(--primary-main));
        }
        .transit-timeline-dot.mid {
          width: 8px;
          height: 8px;
          left: -23px;
          background: var(--bg-card);
          border: 2px solid var(--transit-line-color, var(--primary-main));
        }
        .transit-timeline-code {
          font-size: 0.7rem;
          font-weight: 700;
          padding: 1px 6px;
          border-radius: 5px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          color: var(--text-muted);
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          flex-shrink: 0;
        }
        .transit-timeline-name {
          font-size: 0.78rem;
          color: var(--text-muted);
        }
        .transit-timeline-name.endpoint {
          font-weight: 600;
          color: var(--text-main);
        }
        .transit-timeline-tag {
          font-size: 0.68rem;
          font-weight: 600;
          padding: 1px 6px;
          border-radius: 999px;
          background: rgba(0, 51, 102, 0.08);
          color: var(--primary-main);
        }
        .transit-transfer-pill {
          margin-left: 14px;
          padding: 0.45rem 0.75rem;
          border-left: 2px dashed var(--accent);
          font-size: 0.78rem;
        }
        .transit-summary-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 0.5rem;
          padding: 0.65rem 0.9rem;
          border-radius: 10px;
          background: var(--bg-body);
          border: 1px solid var(--border);
          font-size: 0.86rem;
        }
        .transit-summary-info {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          color: var(--text-main);
        }
        .transit-summary-fare {
          color: var(--text-muted);
        }
        .transit-summary-fare strong {
          color: var(--danger);
          font-size: 1rem;
        }
        @media (max-width: 768px) {
          .form-grid { grid-template-columns: 1fr; }
          .coffee-selector-box { padding: 0.85rem 0.9rem; }
          .coffee-chip-btn, .coffee-brand-btn {
            padding: 7px 12px;
            font-size: 0.82rem;
            min-height: 36px;
          }
          .transit-pair-grid {
            grid-template-columns: 1fr;
            gap: 0.5rem;
          }
        }
      `}</style>
      <ProUpgradeModal
        isOpen={showProModal}
        onClose={() => setShowProModal(false)}
        onSuccess={() => window.location.reload()}
      />
    </Layout>
  );
};

export default AddTransaction;
