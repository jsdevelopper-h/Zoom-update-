/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  Smartphone, 
  Video, 
  MessageCircle, 
  LogOut, 
  History, 
  CreditCard, 
  ShieldCheck,
  Zap,
  ArrowRight,
  Menu,
  X,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Bell,
  Gift,
  User as UserIcon,
  Copy,
  Search,
  Sun,
  Moon,
  Phone,
  Mail,
  Send,
  Bot,
  Ticket,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Globe,
  Map,
  Flag,
  DollarSign
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { GoogleGenAI } from "@google/genai";
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  serverTimestamp,
  doc,
  setDoc,
  getDoc,
  getDocs
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { cn } from './lib/utils';

// --- Constants ---
const RATE_GDS = 145;
const FEE_PERCENT = 10;
const WHATSAPP_NUMBER = "+50937000000"; // Replace with real number

// --- Types ---
type View = 'home' | 'topup' | 'training' | 'history' | 'admin' | 'notifications' | 'profile' | 'auth' | 'support' | 'transfer';

interface Ticket {
  id: string;
  userId: string;
  userEmail: string;
  subject: string;
  message: string;
  status: 'open' | 'closed';
  createdAt: any;
}

interface UserProfile {
  uid: string;
  email: string;
  role: 'admin' | 'user';
  balance: number;
  referralCode: string;
  referredBy?: string;
  hasReceivedWelcomeBonus?: boolean;
}

interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'success' | 'error' | 'info';
  read: boolean;
  createdAt: any;
}

interface TopupRequest {
  id: string;
  amountUSD: number;
  amountGDS: number;
  service: string;
  method: string;
  status: 'pending' | 'completed' | 'rejected';
  phoneNumber: string;
  createdAt: any;
}

interface TrainingVideo {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
}

interface TrainingRequest {
  id: string;
  userId: string;
  userEmail: string;
  method: 'MonCash' | 'NatCash';
  phoneNumber: string;
  status: 'pending' | 'completed' | 'rejected';
  createdAt: any;
  proofBase64?: string;
}

interface TrainingRequest {
  id: string;
  userId: string;
  userEmail: string;
  method: 'MonCash' | 'NatCash';
  phoneNumber: string;
  status: 'pending' | 'completed' | 'rejected';
  createdAt: any;
}

// --- Components ---

const Pagination = ({ 
  currentPage, 
  totalItems, 
  itemsPerPage, 
  onPageChange 
}: { 
  currentPage: number; 
  totalItems: number; 
  itemsPerPage: number; 
  onPageChange: (page: number) => void;
}) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 mt-8">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="p-2 rounded-xl border border-gray-100 dark:border-gray-800 disabled:opacity-30 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
      >
        <ChevronLeft size={20} className="dark:text-white" />
      </button>
      <div className="flex items-center gap-1">
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            className={cn(
              "w-10 h-10 rounded-xl font-bold transition-all",
              currentPage === page 
                ? "bg-[#00209F] text-white shadow-lg" 
                : "text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800"
            )}
          >
            {page}
          </button>
        ))}
      </div>
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="p-2 rounded-xl border border-gray-100 dark:border-gray-800 disabled:opacity-30 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
      >
        <ChevronRight size={20} className="dark:text-white" />
      </button>
    </div>
  );
};

const Navbar = ({ 
  user, 
  profile,
  currentView, 
  setView, 
  onLogin, 
  onLogout,
  theme,
  toggleTheme
}: { 
  user: User | null; 
  profile: UserProfile | null;
  currentView: View; 
  setView: (v: View) => void; 
  onLogin: () => void; 
  onLogout: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const navItems = [
    { id: 'home', label: 'Accueil', icon: Zap },
    { id: 'topup', label: 'Recharge', icon: CreditCard },
    { id: 'transfer', label: 'Transfert D\'argent', icon: ArrowLeftRight },
    { id: 'training', label: 'Formation', icon: Video },
    { id: 'support', label: 'Support', icon: Bot },
    { id: 'history', label: 'Historique', icon: History, protected: true },
    { id: 'notifications', label: 'Notifications', icon: Bell, protected: true },
    { id: 'profile', label: 'Profil', icon: UserIcon, protected: true },
    { id: 'admin', label: 'Admin', icon: ShieldCheck, adminOnly: true },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 shadow-sm transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('home')}>
            <span className="text-2xl font-black tracking-tighter text-[#00209F] dark:text-blue-400">
              ZOOM <span className="text-[#D21034]">HAÏTI</span>
            </span>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-6">
            {user && profile && (
              <div className="mr-4 px-4 py-1 bg-blue-50 dark:bg-blue-900/30 text-[#00209F] dark:text-blue-400 rounded-full font-black text-sm border border-blue-100 dark:border-blue-800">
                {profile.balance.toFixed(2)} GDS
              </div>
            )}
            {navItems.map((item) => (
              ((!item.protected || user) && (!item.adminOnly || user?.email === "jsdea062@gmail.com")) && (
                <button
                  key={item.id}
                  onClick={() => setView(item.id as View)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all duration-300",
                    currentView === item.id 
                      ? "text-white bg-[#00209F] dark:bg-blue-700 shadow-lg shadow-blue-200 dark:shadow-none scale-105" 
                      : "text-[#00209F] dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 hover:scale-105 active:scale-95"
                  )}
                >
                  <item.icon size={18} />
                  {item.label}
                </button>
              )
            ))}
            
            <div className="flex items-center gap-4 ml-4 pl-4 border-l border-gray-200 dark:border-gray-700">
              <button 
                onClick={toggleTheme}
                className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
              >
                {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
              </button>

              {user ? (
                <div className="flex items-center gap-4">
                  <img src={user.photoURL || ''} alt="" className="w-8 h-8 rounded-full border border-gray-200 dark:border-gray-700" />
                  <button 
                    onClick={onLogout}
                    className="text-gray-500 dark:text-gray-400 hover:text-[#D21034] transition-colors"
                  >
                    <LogOut size={20} />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={onLogin}
                  className="bg-[#00209F] dark:bg-blue-600 text-white px-6 py-2 rounded-full font-semibold hover:bg-blue-800 dark:hover:bg-blue-700 transition-all shadow-md"
                >
                  Connexion
                </button>
              )}
            </div>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-4">
            <button 
              onClick={toggleTheme}
              className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
            >
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            {user && <img src={user.photoURL || ''} alt="" className="w-8 h-8 rounded-full" />}
            <button onClick={() => setIsOpen(!isOpen)} className="text-gray-600 dark:text-gray-400">
              {isOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 overflow-hidden"
          >
            <div className="px-4 pt-2 pb-6 space-y-2">
              {navItems.map((item) => (
                ((!item.protected || user) && (!item.adminOnly || user?.email === "jsdea062@gmail.com")) && (
                  <button
                    key={item.id}
                    onClick={() => {
                      setView(item.id as View);
                      setIsOpen(false);
                    }}
                    className={cn(
                      "flex items-center gap-3 w-full px-4 py-3 rounded-xl text-base font-semibold transition-all",
                      currentView === item.id 
                        ? "text-[#00209F] dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30" 
                        : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                    )}
                  >
                    <item.icon size={20} />
                    {item.label}
                  </button>
                )
              ))}
              {!user ? (
                <button 
                  onClick={() => {
                    onLogin();
                    setIsOpen(false);
                  }}
                  className="w-full mt-4 bg-[#00209F] dark:bg-blue-600 text-white py-4 rounded-xl font-bold text-lg shadow-lg"
                >
                  Se connecter
                </button>
              ) : (
                <button 
                  onClick={() => {
                    onLogout();
                    setIsOpen(false);
                  }}
                  className="w-full mt-4 flex items-center justify-center gap-2 text-[#D21034] font-bold py-4 border-2 border-[#D21034]/10 dark:border-[#D21034]/30 rounded-xl"
                >
                  <LogOut size={20} />
                  Déconnexion
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

const Hero = ({ onStart, onSupport }: { onStart: () => void, onSupport: () => void }) => (
  <div className="relative overflow-hidden bg-white dark:bg-gray-950 pt-16 pb-24 transition-colors">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
      <div className="text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 dark:bg-blue-900/30 text-[#00209F] dark:text-blue-400 font-black text-sm mb-8 border border-blue-100 dark:border-blue-800"
        >
          <ShieldCheck size={16} />
          Plateforme 100% Sécurisée & Fiable
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-6xl md:text-9xl font-black text-gray-900 dark:text-white tracking-tighter mb-8 leading-[0.9]"
        >
          Rechargez <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00209F] via-blue-600 to-blue-400">INSTANTANÉ</span> <br />
          vers <span className="text-[#D21034] relative inline-block">
            HAÏTI
            <svg className="absolute -bottom-2 left-0 w-full h-3 text-red-200 dark:text-red-900/40 -z-10" viewBox="0 0 100 10" preserveAspectRatio="none">
              <path d="M0 5 Q 25 0, 50 5 T 100 5" fill="none" stroke="currentColor" strokeWidth="8" />
            </svg>
          </span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="max-w-2xl mx-auto text-xl text-gray-600 dark:text-gray-400 mb-10 font-medium"
        >
          ZOOM HAÏTI est votre partenaire de confiance pour toutes vos transactions financières. Rechargez vos comptes, suivez des formations exclusives et transférez des fonds en toute sécurité vers Haïti et toute la Caraïbe.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
        >
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onStart}
            className="w-full sm:w-auto bg-[#00209F] dark:bg-blue-600 text-white px-10 py-5 rounded-2xl font-black text-xl hover:shadow-2xl hover:shadow-blue-200 dark:hover:shadow-blue-900/30 transition-all flex items-center justify-center gap-3 group"
          >
            Recharger maintenant
            <ArrowRight className="group-hover:translate-x-1 transition-transform" />
          </motion.button>
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onSupport}
            className="w-full sm:w-auto bg-blue-50 dark:bg-blue-900/30 text-[#00209F] dark:text-blue-400 px-10 py-5 rounded-2xl font-black text-xl hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-all flex items-center justify-center gap-3"
          >
            <Bot size={24} />
            Assistant IA
          </motion.button>
          <motion.a 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 text-gray-900 dark:text-white px-10 py-5 rounded-2xl font-black text-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-all shadow-xl flex items-center justify-center gap-3"
          >
            <MessageCircle className="text-green-500" />
            WhatsApp
          </motion.a>
        </motion.div>

        {/* Stats Section */}
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8 max-w-5xl mx-auto"
        >
          {[
            { label: "Transactions", value: "15,000+", icon: Zap },
            { label: "Utilisateurs", value: "5,000+", icon: UserIcon },
            { label: "Taux Fixe", value: "145 GDS", icon: CreditCard },
            { label: "Support IA", value: "24/7", icon: Bot }
          ].map((stat, i) => (
            <div key={i} className="bg-white dark:bg-gray-900 p-8 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-xl hover:shadow-2xl transition-all group">
              <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <stat.icon className="text-[#00209F] dark:text-blue-400" size={24} />
              </div>
              <div className="text-3xl font-black text-gray-900 dark:text-white mb-1">{stat.value}</div>
              <div className="text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">{stat.label}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
    
    {/* Decorative Elements */}
    <div className="absolute top-0 left-0 w-full h-full -z-10 overflow-hidden pointer-events-none">
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-blue-100 dark:bg-blue-900/20 rounded-full blur-3xl opacity-50 animate-pulse" />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-red-100 dark:bg-red-900/20 rounded-full blur-3xl opacity-50 animate-pulse" style={{ animationDelay: '1s' }} />
    </div>
  </div>
);

const TransferView = ({ user, profile }: { user: User | null, profile: UserProfile | null }) => {
  const [loading, setLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Caribbean Transfer States
  const [caribbeanStep, setCaribbeanStep] = useState(1);
  const [caribbeanData, setCaribbeanData] = useState({
    recipientName: '',
    country: '',
    bankName: '',
    accountNumber: '',
    amountUSD: '',
    method: 'MonCash' as 'MonCash' | 'NatCash',
    phone: '',
    proof: null as string | null
  });

  const handleCaribbeanSubmit = async () => {
    if (!user) return alert("Veuillez vous connecter.");
    setLoading(true);
    try {
      await addDoc(collection(db, 'caribbean_transfers'), {
        ...caribbeanData,
        userId: user.uid,
        userEmail: user.email,
        status: 'pending',
        createdAt: serverTimestamp()
      });
      alert("Votre demande de transfert a été envoyée avec succès !");
      setCaribbeanStep(1);
      setShowConfirm(false);
      setCaribbeanData({
        recipientName: '',
        country: '',
        bankName: '',
        accountNumber: '',
        amountUSD: '',
        method: 'MonCash',
        phone: '',
        proof: null
      });
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'envoi de la demande.");
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCaribbeanData(prev => ({ ...prev, proof: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center space-y-4">
        <h2 className="text-4xl font-black text-gray-900 dark:text-white">Transfert d'Argent</h2>
        <p className="text-gray-500 dark:text-gray-400 font-medium">Envoyez des fonds en toute sécurité vers Haïti et toute la Caraïbe.</p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div 
          key="caribbean"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] shadow-2xl border border-gray-100 dark:border-gray-800"
        >
          <div className="flex justify-between items-center mb-8">
            <div className="flex gap-2">
              {[1, 2, 3, 4].map(step => (
                <div 
                  key={step}
                  className={cn(
                    "w-10 h-2 rounded-full transition-all",
                    caribbeanStep >= step ? "bg-[#00209F]" : "bg-gray-100 dark:bg-gray-800"
                  )}
                />
              ))}
            </div>
            <span className="text-sm font-black text-gray-400 uppercase tracking-widest">Étape {caribbeanStep}/4</span>
          </div>

          {caribbeanStep === 1 && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 p-6 bg-blue-50 dark:bg-blue-900/20 rounded-3xl mb-6">
                <div className="w-16 h-16 bg-white dark:bg-gray-900 rounded-2xl flex items-center justify-center shadow-sm shrink-0">
                  <Globe className="text-[#00209F] dark:text-blue-400" size={32} />
                </div>
                <div>
                  <h4 className="text-xl font-black text-gray-900 dark:text-white">Destination & Destinataire</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Envoyez des USD vers Haïti, la République Dominicaine, etc.</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-black text-gray-400 uppercase tracking-widest">Nom du Destinataire</label>
                  <input 
                    type="text" 
                    value={caribbeanData.recipientName}
                    onChange={(e) => setCaribbeanData(prev => ({ ...prev, recipientName: e.target.value }))}
                    placeholder="Nom complet"
                    className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-2xl outline-none font-bold dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-black text-gray-400 uppercase tracking-widest">Pays</label>
                    <select 
                      value={caribbeanData.country}
                      onChange={(e) => setCaribbeanData(prev => ({ ...prev, country: e.target.value }))}
                      className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-2xl outline-none font-bold dark:text-white"
                    >
                      <option value="">Sélectionner un pays</option>
                      <option value="HT">Haïti</option>
                      <option value="RD">République Dominicaine</option>
                      <option value="JM">Jamaïque</option>
                      <option value="CU">Cuba</option>
                      <option value="BS">Bahamas</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-black text-gray-400 uppercase tracking-widest">Banque / Wallet / Agence</label>
                    <input 
                      type="text" 
                      value={caribbeanData.bankName}
                      onChange={(e) => setCaribbeanData(prev => ({ ...prev, bankName: e.target.value }))}
                      placeholder="Ex: MonCash, Banreservas, etc."
                      className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-2xl outline-none font-bold dark:text-white"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-black text-gray-400 uppercase tracking-widest">Numéro de Compte / Téléphone</label>
                  <input 
                    type="text" 
                    value={caribbeanData.accountNumber}
                    onChange={(e) => setCaribbeanData(prev => ({ ...prev, accountNumber: e.target.value }))}
                    placeholder="Numéro de compte ou téléphone du destinataire"
                    className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-2xl outline-none font-bold dark:text-white"
                  />
                </div>
              </div>

              <button 
                onClick={() => setCaribbeanStep(2)}
                disabled={!caribbeanData.recipientName || !caribbeanData.country || !caribbeanData.accountNumber}
                className="w-full bg-[#00209F] text-white py-5 rounded-2xl font-black text-xl hover:shadow-xl transition-all disabled:opacity-50"
              >
                Suivant
              </button>
            </div>
          )}

          {caribbeanStep === 2 && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <DollarSign className="text-[#00209F] dark:text-blue-400" size={40} />
                </div>
                <h4 className="text-2xl font-black dark:text-white">Montant du Transfert</h4>
                <p className="text-gray-500 dark:text-gray-400 font-medium">Entrez le montant en USD que vous souhaitez envoyer.</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-black text-gray-400 uppercase tracking-widest">Montant (USD)</label>
                  <input 
                    type="number" 
                    value={caribbeanData.amountUSD}
                    onChange={(e) => setCaribbeanData(prev => ({ ...prev, amountUSD: e.target.value }))}
                    placeholder="0.00"
                    className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-2xl outline-none font-bold text-3xl text-center dark:text-white"
                  />
                </div>
                <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-2xl space-y-3">
                  <div className="flex justify-between font-bold">
                    <span className="text-gray-500">Taux de change</span>
                    <span className="dark:text-white">1 USD = {RATE_GDS} GDS</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span className="text-gray-500">Frais de service (5%)</span>
                    <span className="dark:text-white">{(parseFloat(caribbeanData.amountUSD || '0') * 0.05).toFixed(2)} USD</span>
                  </div>
                  <div className="pt-3 border-t border-gray-200 dark:border-gray-700 flex justify-between text-xl font-black">
                    <span className="text-gray-900 dark:text-white">Total à payer</span>
                    <span className="text-[#00209F] dark:text-blue-400">{(parseFloat(caribbeanData.amountUSD || '0') * 1.05 * RATE_GDS).toFixed(2)} GDS</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={() => setCaribbeanStep(1)}
                  className="flex-1 py-5 rounded-2xl font-black text-xl bg-gray-100 dark:bg-gray-800 text-gray-500"
                >
                  Retour
                </button>
                <button 
                  onClick={() => setCaribbeanStep(3)}
                  disabled={!caribbeanData.amountUSD || parseFloat(caribbeanData.amountUSD) <= 0}
                  className="flex-[2] bg-[#00209F] text-white py-5 rounded-2xl font-black text-xl hover:shadow-xl transition-all disabled:opacity-50"
                >
                  Suivant
                </button>
              </div>
            </div>
          )}

          {caribbeanStep === 3 && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Smartphone className="text-[#00209F] dark:text-blue-400" size={40} />
                </div>
                <h4 className="text-2xl font-black dark:text-white">Mode de Paiement</h4>
                <p className="text-gray-500 dark:text-gray-400 font-medium">Payez via MonCash ou NatCash pour finaliser le transfert.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {['MonCash', 'NatCash'].map(m => (
                  <button
                    key={m}
                    onClick={() => setCaribbeanData(prev => ({ ...prev, method: m as any }))}
                    className={cn(
                      "p-6 rounded-2xl border-2 transition-all flex flex-col items-center gap-3",
                      caribbeanData.method === m 
                        ? "border-[#00209F] bg-blue-50 dark:bg-blue-900/20" 
                        : "border-gray-100 dark:border-gray-800 hover:border-gray-200"
                    )}
                  >
                    <div className="w-12 h-12 rounded-full bg-white dark:bg-gray-900 flex items-center justify-center shadow-sm">
                      <Smartphone className={m === 'MonCash' ? "text-red-600" : "text-blue-600"} />
                    </div>
                    <span className="font-black dark:text-white">{m}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-black text-gray-400 uppercase tracking-widest">Numéro de téléphone {caribbeanData.method}</label>
                <input 
                  type="tel" 
                  value={caribbeanData.phone}
                  onChange={(e) => setCaribbeanData(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="Ex: 44556677"
                  className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-2xl outline-none font-bold dark:text-white"
                />
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={() => setCaribbeanStep(2)}
                  className="flex-1 py-5 rounded-2xl font-black text-xl bg-gray-100 dark:bg-gray-800 text-gray-500"
                >
                  Retour
                </button>
                <button 
                  onClick={() => setCaribbeanStep(4)}
                  disabled={!caribbeanData.phone}
                  className="flex-[2] bg-[#00209F] text-white py-5 rounded-2xl font-black text-xl hover:shadow-xl transition-all disabled:opacity-50"
                >
                  Suivant
                </button>
              </div>
            </div>
          )}

          {caribbeanStep === 4 && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Upload className="text-[#00209F] dark:text-blue-400" size={40} />
                </div>
                <h4 className="text-2xl font-black dark:text-white">Preuve de Paiement</h4>
                <p className="text-gray-500 dark:text-gray-400 font-medium">Téléchargez une capture d'écran de votre transaction {caribbeanData.method}.</p>
              </div>

              <div className="space-y-4">
                <div className="relative group">
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden" 
                    id="caribbean-proof"
                  />
                  <label 
                    htmlFor="caribbean-proof"
                    className="flex flex-col items-center justify-center w-full h-48 border-4 border-dashed border-gray-200 dark:border-gray-700 rounded-[2rem] cursor-pointer hover:border-[#00209F] dark:hover:border-blue-500 transition-all bg-gray-50 dark:bg-gray-800"
                  >
                    {caribbeanData.proof ? (
                      <img src={caribbeanData.proof} alt="Preuve" className="w-full h-full object-contain p-4" />
                    ) : (
                      <>
                        <Upload className="text-gray-400 mb-2" size={40} />
                        <span className="font-bold text-gray-500">Cliquez pour ajouter la preuve</span>
                      </>
                    )}
                  </label>
                </div>

                <div className="p-6 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
                  <h5 className="font-black text-[#00209F] dark:text-blue-400 mb-2">Récapitulatif</h5>
                  <div className="text-sm space-y-1 font-medium dark:text-gray-300">
                    <p>Destinataire: {caribbeanData.recipientName} ({caribbeanData.country})</p>
                    <p>Montant: {caribbeanData.amountUSD} USD</p>
                    <p>Total à payer: {(parseFloat(caribbeanData.amountUSD || '0') * 1.05 * RATE_GDS).toFixed(2)} GDS</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={() => setCaribbeanStep(3)}
                  className="flex-1 py-5 rounded-2xl font-black text-xl bg-gray-100 dark:bg-gray-800 text-gray-500"
                >
                  Retour
                </button>
                <button 
                  onClick={() => setShowConfirm(true)}
                  disabled={loading || !caribbeanData.proof}
                  className="flex-[2] bg-[#00209F] text-white py-5 rounded-2xl font-black text-xl hover:shadow-xl transition-all disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {loading ? <Loader2 className="animate-spin" /> : "Confirmer le Transfert"}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {showConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowConfirm(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-white dark:bg-gray-900 rounded-[2.5rem] p-8 shadow-2xl border border-gray-100 dark:border-gray-800"
            >
              <div className="text-center space-y-6">
                <div className="w-20 h-20 bg-yellow-50 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto">
                  <AlertCircle className="text-yellow-600 dark:text-yellow-400" size={40} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-black dark:text-white">Confirmer le Transfert ?</h3>
                  <p className="text-gray-500 dark:text-gray-400 font-medium">Veuillez vérifier les détails avant de confirmer. Cette action est irréversible.</p>
                </div>

                <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-2xl space-y-4 text-left">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-gray-400 uppercase">Destinataire</span>
                    <span className="font-black dark:text-white">{caribbeanData.recipientName}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-gray-400 uppercase">Pays</span>
                    <span className="font-black dark:text-white">{caribbeanData.country}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-gray-400 uppercase">Montant</span>
                    <span className="text-2xl font-black text-[#00209F] dark:text-blue-400">{caribbeanData.amountUSD} USD</span>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button 
                    onClick={() => setShowConfirm(false)}
                    className="flex-1 py-4 rounded-2xl font-black text-gray-500 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
                  >
                    Annuler
                  </button>
                  <button 
                    onClick={handleCaribbeanSubmit}
                    disabled={loading}
                    className="flex-[2] bg-[#00209F] text-white py-4 rounded-2xl font-black hover:shadow-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading ? <Loader2 className="animate-spin" /> : "Confirmer"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-3xl border border-blue-100 dark:border-blue-800">
        <div className="flex gap-4">
          <div className="w-12 h-12 bg-white dark:bg-gray-900 rounded-2xl flex items-center justify-center shadow-sm shrink-0">
            <ShieldCheck className="text-[#00209F] dark:text-blue-400" size={24} />
          </div>
          <div>
            <h4 className="font-black text-gray-900 dark:text-white">Transfert Sécurisé</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Tous les transferts ZOOM HAÏTI sont sécurisés et vérifiés par notre équipe.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const TopupForm = ({ user, onComplete }: { user: User | null; onComplete: () => void }) => {
  const [amountUSD, setAmountUSD] = useState<string>('');
  const [service, setService] = useState<string>('PayPal');
  const [method, setMethod] = useState<string>('MonCash');
  const [phone, setPhone] = useState<string>('');
  const [proof, setProof] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amountGDS = amountUSD ? parseFloat(amountUSD) * RATE_GDS : 0;
  const fees = amountGDS * (FEE_PERCENT / 100);
  const totalGDS = amountGDS + fees;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProof(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return alert("Veuillez vous connecter pour continuer.");
    if (!amountUSD || !phone || !proof) return alert("Veuillez remplir tous les champs.");

    setLoading(true);
    setError(null);

    try {
      await addDoc(collection(db, 'topups'), {
        amountUSD: parseFloat(amountUSD),
        amountGDS: totalGDS,
        service,
        method,
        phoneNumber: phone,
        proofBase64: proof,
        status: 'pending',
        userId: user.uid,
        userEmail: user.email,
        createdAt: serverTimestamp(),
      });
      onComplete();
    } catch (err) {
      console.error(err);
      setError("Une erreur est survenue lors de l'envoi de votre demande.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center space-y-4">
        <h2 className="text-5xl font-black text-gray-900 dark:text-white tracking-tight">Nouvelle Recharge</h2>
        <p className="text-xl text-gray-500 dark:text-gray-400 font-medium">Remplissez les détails pour recharger votre compte Wise, PayPal ou Crypto.</p>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-gray-900 rounded-[3rem] shadow-2xl overflow-hidden border border-gray-100 dark:border-gray-800"
      >
        <div className="grid grid-cols-1 lg:grid-cols-5">
          <div className="lg:col-span-3 p-8 md:p-12 space-y-8">
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className="text-sm font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Service</label>
                  <div className="relative">
                    <select 
                      value={service}
                      onChange={(e) => setService(e.target.value)}
                      className="w-full px-5 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-2xl outline-none transition-all font-bold text-lg appearance-none dark:text-white"
                    >
                      <option>Wise</option>
                      <option>PayPal</option>
                      <option>PEXX</option>
                      <option>Meru</option>
                      <option>Binance</option>
                    </select>
                    <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-gray-400 pointer-events-none" size={20} />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Paiement</label>
                  <div className="relative">
                    <select 
                      value={method}
                      onChange={(e) => setMethod(e.target.value)}
                      className="w-full px-5 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-2xl outline-none transition-all font-bold text-lg appearance-none dark:text-white"
                    >
                      <option>MonCash</option>
                      <option>NatCash</option>
                    </select>
                    <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-gray-400 pointer-events-none" size={20} />
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Montant (USD)</label>
                <div className="relative">
                  <span className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 font-black text-2xl">$</span>
                  <input 
                    type="number" 
                    value={amountUSD}
                    onChange={(e) => setAmountUSD(e.target.value)}
                    placeholder="0.00"
                    className="w-full pl-12 pr-5 py-5 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-2xl outline-none transition-all font-black text-2xl dark:text-white"
                    required
                  />
                </div>
              </div>
              
              <div className="space-y-3">
                <label className="text-sm font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Compte à recharger</label>
                <div className="relative">
                  <Smartphone className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                  <input 
                    type="text" 
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Email ou Numéro..."
                    className="w-full pl-12 pr-5 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-2xl outline-none transition-all font-bold text-lg dark:text-white"
                    required
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Preuve de Paiement</label>
                <div className="relative group">
                  <input 
                    type="file" 
                    onChange={handleFileChange}
                    className="hidden" 
                    id="proof-upload"
                    accept="image/*"
                  />
                  <label 
                    htmlFor="proof-upload"
                    className="w-full flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-[2rem] cursor-pointer hover:border-[#00209F] dark:hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-900/10 transition-all group"
                  >
                    {proof ? (
                      <div className="flex items-center gap-3 text-green-600 dark:text-green-400 font-black">
                        <CheckCircle2 size={32} />
                        <span>Image sélectionnée</span>
                      </div>
                    ) : (
                      <>
                        <div className="w-16 h-16 bg-gray-50 dark:bg-gray-800 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Upload className="text-gray-400 group-hover:text-[#00209F] dark:group-hover:text-blue-400" size={32} />
                        </div>
                        <div className="text-center">
                          <p className="font-black text-gray-900 dark:text-white">Cliquez pour télécharger</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Capture d'écran du transfert</p>
                        </div>
                      </>
                    )}
                  </label>
                </div>
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-[#00209F] to-blue-600 text-white py-6 rounded-2xl font-black text-xl hover:shadow-2xl hover:scale-[1.02] transition-all disabled:opacity-50 flex items-center justify-center gap-3"
              >
                {loading ? <Loader2 className="animate-spin" /> : (
                  <>
                    <Zap size={24} />
                    Confirmer la Recharge
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-gray-50 dark:bg-gray-800/50 p-8 md:p-12 border-l border-gray-100 dark:border-gray-800 space-y-8">
            <div className="space-y-6">
              <h4 className="text-xl font-black text-gray-900 dark:text-white">Résumé du Paiement</h4>
              <div className="space-y-4">
                <div className="flex justify-between text-gray-500 dark:text-gray-400 font-bold">
                  <span>Taux</span>
                  <span className="text-gray-900 dark:text-white">1 USD = {RATE_GDS} GDS</span>
                </div>
                <div className="flex justify-between text-gray-500 dark:text-gray-400 font-bold">
                  <span>Frais (10%)</span>
                  <span className="text-gray-900 dark:text-white">{fees.toFixed(2)} GDS</span>
                </div>
                <div className="h-px bg-gray-200 dark:bg-gray-700" />
                <div className="flex justify-between items-center">
                  <span className="text-gray-900 dark:text-white font-black">Total à payer</span>
                  <span className="text-3xl font-black text-[#00209F] dark:text-blue-400">{totalGDS.toFixed(2)} GDS</span>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <h4 className="text-xl font-black text-gray-900 dark:text-white flex items-center gap-2">
                <AlertCircle className="text-[#D21034]" size={24} />
                Instructions
              </h4>
              <div className="space-y-4">
                <div className="p-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
                  <p className="text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Compte {method}</p>
                  <p className="text-lg font-black text-[#00209F] dark:text-blue-400">
                    {method === 'MonCash' ? '47900856' : '33854300'}
                  </p>
                  <p className="text-sm font-bold text-gray-600 dark:text-gray-400">Nom: Zoom Haiti</p>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium leading-relaxed">
                  1. Envoyez le montant exact en GDS.<br />
                  2. Prenez une capture d'écran.<br />
                  3. Téléchargez la preuve et validez.
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

const HistoryView = ({ user }: { user: User | null }) => {
  const [requests, setRequests] = useState<TopupRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'topups'), 
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TopupRequest)));
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  const filteredRequests = requests.filter(req => 
    req.service.toLowerCase().includes(searchQuery.toLowerCase()) ||
    req.method.toLowerCase().includes(searchQuery.toLowerCase()) ||
    req.phoneNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedRequests = filteredRequests.slice(startIndex, startIndex + itemsPerPage);

  if (loading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin text-[#00209F] dark:text-blue-400" size={40} /></div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-3xl font-black text-gray-900 dark:text-white">Historique des Transactions</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="Rechercher..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="pl-10 pr-4 py-2 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl outline-none focus:border-[#00209F] dark:focus:border-blue-500 transition-all w-full md:w-64 dark:text-white"
          />
        </div>
      </div>

      {filteredRequests.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 p-12 rounded-3xl text-center border border-gray-100 dark:border-gray-800">
          <div className="w-20 h-20 bg-gray-50 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <History className="text-gray-300 dark:text-gray-600" size={40} />
          </div>
          <p className="text-gray-500 dark:text-gray-400 font-medium">Aucune transaction trouvée.</p>
        </div>
      ) : (
        <>
          <div className="grid gap-4">
            {paginatedRequests.map((req) => (
              <motion.div 
                key={req.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-xl flex items-center justify-center",
                    req.status === 'completed' ? "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400" : 
                    req.status === 'rejected' ? "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400" : "bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400"
                  )}>
                    {req.status === 'completed' ? <CheckCircle2 /> : req.status === 'rejected' ? <X /> : <Loader2 className="animate-spin" />}
                  </div>
                  <div>
                    <div className="font-black text-lg dark:text-white">{req.amountGDS.toFixed(2)} GDS</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400 font-medium">{req.service} via {req.method} • {req.phoneNumber}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between md:justify-end gap-6">
                  <div className="text-right">
                    <div className="text-sm font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Statut</div>
                    <div className={cn(
                      "font-bold capitalize",
                      req.status === 'completed' ? "text-green-600 dark:text-green-400" : 
                      req.status === 'rejected' ? "text-red-600 dark:text-red-400" : "text-orange-600 dark:text-orange-400"
                    )}>
                      {req.status === 'pending' ? 'En attente' : req.status}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Date</div>
                    <div className="font-bold text-gray-700 dark:text-gray-300">
                      {req.createdAt?.toDate().toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
          <Pagination 
            currentPage={currentPage}
            totalItems={filteredRequests.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
          />
        </>
      )}
    </div>
  );
};

const NotificationsView = ({ user }: { user: User | null }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setNotifications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Notification)));
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  const markAsRead = async (id: string) => {
    try {
      await setDoc(doc(db, 'notifications', id), { read: true }, { merge: true });
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin text-[#00209F] dark:text-blue-400" size={40} /></div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h2 className="text-3xl font-black text-gray-900 dark:text-white">Vos Notifications</h2>
      {notifications.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 p-12 rounded-3xl text-center border border-gray-100 dark:border-gray-800">
          <div className="w-20 h-20 bg-gray-50 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <Bell className="text-gray-300 dark:text-gray-600" size={40} />
          </div>
          <p className="text-gray-500 dark:text-gray-400 font-medium">Aucune notification pour le moment.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {notifications.map((notif) => (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => !notif.read && markAsRead(notif.id)}
              className={cn(
                "p-6 rounded-2xl border transition-all cursor-pointer",
                notif.read 
                  ? "bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 opacity-75" 
                  : "bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800 shadow-sm"
              )}
            >
              <div className="flex items-start gap-4">
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                  notif.type === 'success' ? "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400" :
                  notif.type === 'error' ? "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400" : "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                )}>
                  {notif.type === 'success' ? <CheckCircle2 size={20} /> : notif.type === 'error' ? <AlertCircle size={20} /> : <Bell size={20} />}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <h3 className={cn("font-black text-lg", notif.read ? "text-gray-600 dark:text-gray-400" : "text-gray-900 dark:text-white")}>{notif.title}</h3>
                    <span className="text-xs text-gray-400 dark:text-gray-500 font-medium">{notif.createdAt?.toDate().toLocaleString()}</span>
                  </div>
                  <p className={cn("font-medium", notif.read ? "text-gray-500 dark:text-gray-500" : "text-gray-600 dark:text-gray-300")}>{notif.message}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

const ProfileView = ({ user, profile }: { user: User | null; profile: UserProfile | null }) => {
  const [referralInput, setReferralInput] = useState('');
  const [loading, setLoading] = useState(false);

  const applyReferral = async () => {
    if (!user || !profile || !referralInput) return;
    if (referralInput === profile.referralCode) return alert("Vous ne pouvez pas utiliser votre propre code.");
    if (profile.referredBy) return alert("Vous avez déjà utilisé un code de parrainage.");

    setLoading(true);
    try {
      // Find user with this referral code
      const q = query(collection(db, 'users'), where('referralCode', '==', referralInput));
      const querySnap = await getDocs(q);
      
      if (querySnap.empty) {
        alert("Code de parrainage invalide.");
      } else {
        const referrer = querySnap.docs[0].data();
        await setDoc(doc(db, 'users', user.uid), { referredBy: referrer.uid }, { merge: true });
        alert("Code de parrainage appliqué avec succès !");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Copié !");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-800 flex flex-col md:flex-row items-center gap-8">
        <img src={user?.photoURL || ''} alt="" className="w-32 h-32 rounded-full border-4 border-blue-50 dark:border-blue-900/30 shadow-lg" />
        <div className="text-center md:text-left flex-1">
          <h2 className="text-3xl font-black text-gray-900 dark:text-white mb-1">{user?.displayName}</h2>
          <p className="text-gray-500 dark:text-gray-400 font-medium mb-4">{user?.email}</p>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 dark:bg-blue-900/30 text-[#00209F] dark:text-blue-400 font-black text-lg">
            Solde: {profile?.balance.toFixed(2)} GDS
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow-lg border border-gray-100 dark:border-gray-800">
          <div className="w-12 h-12 bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-2xl flex items-center justify-center mb-6">
            <Gift size={24} />
          </div>
          <h3 className="text-2xl font-black mb-2 dark:text-white">Programme de Parrainage</h3>
          <p className="text-gray-600 dark:text-gray-400 font-medium mb-6">Partagez votre code et gagnez 5% de bonus sur la première recharge de vos amis !</p>
          
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1">Votre Code</div>
                <div className="text-xl font-black text-[#00209F] dark:text-blue-400">{profile?.referralCode}</div>
              </div>
              <button 
                onClick={() => copyToClipboard(profile?.referralCode || '')}
                className="p-3 bg-white dark:bg-gray-700 text-gray-500 dark:text-gray-400 rounded-xl shadow-sm hover:text-[#00209F] dark:hover:text-blue-400 transition-colors"
              >
                <Copy size={20} />
              </button>
            </div>

            {!profile?.referredBy && (
              <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                <label className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-2 block">Avez-vous été parrainé ?</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={referralInput}
                    onChange={(e) => setReferralInput(e.target.value)}
                    placeholder="Entrez un code"
                    className="flex-1 px-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl outline-none border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 dark:text-white"
                  />
                  <button 
                    onClick={applyReferral}
                    disabled={loading}
                    className="px-6 bg-[#00209F] dark:bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-800 dark:hover:bg-blue-700 transition-all disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="animate-spin" size={20} /> : "Appliquer"}
                  </button>
                </div>
              </div>
            )}
            {profile?.referredBy && (
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400 font-bold bg-green-50 dark:bg-green-900/20 p-4 rounded-xl">
                <CheckCircle2 size={20} />
                Code de parrainage appliqué !
              </div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow-lg border border-gray-100 dark:border-gray-800">
          <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 text-[#00209F] dark:text-blue-400 rounded-2xl flex items-center justify-center mb-6">
            <ShieldCheck size={24} />
          </div>
          <h3 className="text-2xl font-black mb-2 dark:text-white">Sécurité du Compte</h3>
          <p className="text-gray-600 dark:text-gray-400 font-medium mb-6">Vos données sont protégées par notre système de sécurité avancé.</p>
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300 font-bold">
              <CheckCircle2 className="text-green-500" size={18} />
              Authentification Google
            </div>
            <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300 font-bold">
              <CheckCircle2 className="text-green-500" size={18} />
              Transactions cryptées
            </div>
            <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300 font-bold">
              <CheckCircle2 className="text-green-500" size={18} />
              Support client prioritaire
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const AuthView = ({ onComplete }: { onComplete: () => void }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
      }
      onComplete();
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') setError("Cet email est déjà utilisé.");
      else if (err.code === 'auth/invalid-credential') setError("Identifiants invalides.");
      else if (err.code === 'auth/weak-password') setError("Le mot de passe est trop court.");
      else setError("Une erreur est survenue. Assurez-vous que l'authentification par email est activée dans la console Firebase.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      onComplete();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-gray-900 rounded-3xl shadow-2xl overflow-hidden border border-gray-100 dark:border-gray-800">
      <div className="bg-[#00209F] dark:bg-blue-600 p-8 text-white text-center">
        <h2 className="text-3xl font-black mb-2">{isLogin ? 'Connexion' : 'Inscription'}</h2>
        <p className="opacity-80">Accédez à votre espace ZOOM HAÏTI</p>
      </div>

      <form onSubmit={handleSubmit} className="p-8 space-y-6">
        {!isLogin && (
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Nom Complet</label>
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jean Dupont"
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-xl outline-none transition-all font-medium dark:text-white"
              required
            />
          </div>
        )}

        <div className="space-y-2">
          <label className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Email</label>
          <input 
            type="email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@exemple.com"
            className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-xl outline-none transition-all font-medium dark:text-white"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Mot de passe</label>
          <input 
            type="password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-xl outline-none transition-all font-medium dark:text-white"
            required
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 text-[#D21034] bg-red-50 dark:bg-red-900/20 p-4 rounded-xl font-semibold text-sm">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <button 
          type="submit"
          disabled={loading}
          className="w-full bg-[#00209F] dark:bg-blue-600 text-white py-4 rounded-xl font-black text-lg hover:bg-blue-800 dark:hover:bg-blue-700 transition-all shadow-lg disabled:opacity-50 flex items-center justify-center gap-3"
        >
          {loading ? <Loader2 className="animate-spin" /> : (isLogin ? 'Se connecter' : "S'inscrire")}
        </button>

        <div className="relative flex items-center justify-center py-2">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200 dark:border-gray-800"></div></div>
          <span className="relative px-4 bg-white dark:bg-gray-900 text-sm text-gray-400 font-bold uppercase">Ou</span>
        </div>

        <button 
          type="button"
          onClick={handleGoogleLogin}
          className="w-full bg-white dark:bg-gray-800 border-2 border-gray-100 dark:border-gray-700 text-gray-700 dark:text-white py-4 rounded-xl font-bold text-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all flex items-center justify-center gap-3"
        >
          <img src="https://www.google.com/favicon.ico" alt="" className="w-5 h-5" />
          Continuer avec Google
        </button>

        <p className="text-center text-gray-500 dark:text-gray-400 font-medium">
          {isLogin ? "Pas encore de compte ?" : "Déjà un compte ?"}
          <button 
            type="button"
            onClick={() => setIsLogin(!isLogin)}
            className="ml-2 text-[#00209F] dark:text-blue-400 font-black hover:underline"
          >
            {isLogin ? "S'inscrire" : "Se connecter"}
          </button>
        </p>
      </form>
    </div>
  );
};

const TrainingView = ({ user, profile }: { user: User | null; profile: UserProfile | null }) => {
  const [videos, setVideos] = useState<TrainingVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [registering, setRegistering] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [method, setMethod] = useState<'MonCash' | 'NatCash'>('MonCash');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [proof, setProof] = useState<string | null>(null);
  const [pendingRequest, setPendingRequest] = useState<boolean>(false);

  useEffect(() => {
    if (!user) {
      setHasAccess(false);
      setLoading(false);
      return;
    }

    const checkAccess = async () => {
      try {
        const accessDoc = await getDoc(doc(db, 'training_access', user.uid));
        if (accessDoc.exists()) {
          setHasAccess(true);
        } else {
          const q = query(
            collection(db, 'training_requests'),
            where('userId', '==', user.uid),
            where('status', '==', 'pending')
          );
          const snapshot = await getDocs(q);
          setPendingRequest(!snapshot.empty);
          setHasAccess(false);
        }
      } catch (err) {
        console.error(err);
        setHasAccess(false);
      } finally {
        setLoading(false);
      }
    };

    checkAccess();

    const unsubscribe = onSnapshot(collection(db, 'training'), (snapshot) => {
      setVideos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TrainingVideo)));
    });
    return () => unsubscribe();
  }, [user]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setProof(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert("Veuillez vous connecter pour vous inscrire.");
      return;
    }
    if (!phoneNumber || !proof) {
      alert("Veuillez remplir tous les champs et ajouter une preuve de paiement.");
      return;
    }

    setRegistering(true);
    try {
      await addDoc(collection(db, 'training_requests'), {
        userId: user.uid,
        userEmail: user.email,
        method,
        phoneNumber,
        proofBase64: proof,
        status: 'pending',
        createdAt: serverTimestamp()
      });

      setPendingRequest(true);
      setShowPayment(false);
      alert("Votre demande d'inscription a été envoyée. Un administrateur validera votre accès sous peu.");
    } catch (err) {
      console.error(err);
      alert("Une erreur est survenue lors de l'envoi de la demande.");
    } finally {
      setRegistering(false);
    }
  };

  const filteredVideos = videos.filter(video => 
    video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    video.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin text-[#00209F] dark:text-blue-400" size={40} /></div>;

  if (!hasAccess) {
    return (
      <div className="max-w-4xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-900 rounded-[3rem] shadow-2xl overflow-hidden border border-gray-100 dark:border-gray-800"
        >
          <div className="bg-gradient-to-br from-[#00209F] to-blue-700 p-12 text-white text-center">
            <div className="w-20 h-20 bg-white/20 rounded-3xl flex items-center justify-center mx-auto mb-6 backdrop-blur-xl">
              <Gift size={40} />
            </div>
            <h2 className="text-4xl md:text-5xl font-black mb-4">Accès à la Formation</h2>
            <p className="text-xl opacity-80 max-w-xl mx-auto">Inscrivez-vous pour accéder à tous nos tutoriels exclusifs et ressources de formation.</p>
          </div>

          <div className="p-12 space-y-10">
            {pendingRequest ? (
              <div className="bg-orange-50 dark:bg-orange-900/20 p-8 rounded-[2rem] border border-orange-100 dark:border-orange-800 text-center space-y-4">
                <Loader2 className="animate-spin text-orange-500 mx-auto" size={48} />
                <h3 className="text-2xl font-black text-orange-700 dark:text-orange-400">Demande en attente</h3>
                <p className="text-orange-600 dark:text-orange-300 font-medium">Votre paiement est en cours de vérification par un administrateur. Vous recevrez une notification dès que votre accès sera activé.</p>
              </div>
            ) : showPayment ? (
              <form onSubmit={handleRegister} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <label className="text-sm font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Moyen de Paiement</label>
                    <div className="grid grid-cols-2 gap-4">
                      {['MonCash', 'NatCash'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMethod(m as any)}
                          className={cn(
                            "py-4 rounded-2xl font-black text-lg transition-all border-2",
                            method === m 
                              ? "bg-[#00209F] text-white border-[#00209F] shadow-lg" 
                              : "bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-transparent hover:bg-gray-100 dark:hover:bg-gray-700"
                          )}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-sm font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Votre Numéro {method}</label>
                    <input 
                      type="tel" 
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="Numéro de téléphone"
                      className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-2xl outline-none transition-all font-bold text-lg dark:text-white"
                      required
                    />
                  </div>
                </div>

                <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-2xl border border-blue-100 dark:border-blue-800 space-y-4">
                  <h4 className="font-black text-[#00209F] dark:text-blue-400 flex items-center gap-2">
                    <AlertCircle size={20} />
                    Instructions de Paiement
                  </h4>
                  <div className="flex justify-between items-center">
                    <p className="text-gray-700 dark:text-gray-300 font-medium">Envoyez <span className="font-black text-[#00209F] dark:text-blue-400">500 GDS</span> au numéro :</p>
                    <span className="text-xl font-black text-[#00209F] dark:text-blue-400">{method === 'MonCash' ? '47900856' : '33854300'}</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-sm font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Preuve de Paiement</label>
                  <div className="relative group">
                    <input 
                      type="file" 
                      onChange={handleFileChange}
                      className="hidden" 
                      id="training-proof"
                      accept="image/*"
                    />
                    <label 
                      htmlFor="training-proof"
                      className="w-full flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-[2rem] cursor-pointer hover:border-[#00209F] dark:hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-900/10 transition-all group"
                    >
                      {proof ? (
                        <div className="flex items-center gap-3 text-green-600 dark:text-green-400 font-black">
                          <CheckCircle2 size={32} />
                          <span>Preuve sélectionnée</span>
                        </div>
                      ) : (
                        <>
                          <Upload className="text-gray-400 group-hover:text-[#00209F] dark:group-hover:text-blue-400" size={32} />
                          <p className="font-black text-gray-900 dark:text-white">Télécharger la capture d'écran</p>
                        </>
                      )}
                    </label>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setShowPayment(false)}
                    className="flex-1 py-5 rounded-2xl font-black text-xl text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
                  >
                    Annuler
                  </button>
                  <button 
                    type="submit"
                    disabled={registering}
                    className="flex-[2] bg-[#00209F] dark:bg-blue-600 text-white py-5 rounded-2xl font-black text-xl hover:shadow-2xl hover:scale-[1.02] transition-all disabled:opacity-50 flex items-center justify-center gap-3"
                  >
                    {registering ? <Loader2 className="animate-spin" /> : "Confirmer le Paiement"}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {[
                    { title: "Vidéos HD", desc: "Tutoriels étape par étape.", icon: Video },
                    { title: "Ressources", desc: "Fichiers et guides PDF.", icon: Upload },
                    { title: "Support", desc: "Aide personnalisée.", icon: Bot }
                  ].map((item, i) => (
                    <div key={i} className="text-center space-y-3">
                      <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 rounded-2xl flex items-center justify-center mx-auto text-[#00209F] dark:text-blue-400">
                        <item.icon size={24} />
                      </div>
                      <h4 className="font-black dark:text-white">{item.title}</h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{item.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-gray-50 dark:bg-gray-800/50 p-8 rounded-[2rem] border border-gray-100 dark:border-gray-700">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h4 className="text-xl font-black text-gray-900 dark:text-white">Frais d'inscription</h4>
                      <p className="text-gray-500 dark:text-gray-400 font-medium">Paiement unique via MonCash ou NatCash.</p>
                    </div>
                    <div className="text-3xl font-black text-[#00209F] dark:text-blue-400">500 GDS</div>
                  </div>
                  
                  <button 
                    onClick={() => setShowPayment(true)}
                    className="w-full bg-[#00209F] dark:bg-blue-600 text-white py-5 rounded-2xl font-black text-xl hover:shadow-2xl hover:scale-[1.02] transition-all flex items-center justify-center gap-3"
                  >
                    <Zap size={24} />
                    S'inscrire Maintenant
                  </button>
                </div>
              </>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-12">
      <div className="text-center max-w-3xl mx-auto space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 font-black text-sm mb-6 border border-green-100 dark:border-green-800">
            <CheckCircle2 size={16} />
            Accès Premium Activé
          </div>
          <h2 className="text-5xl md:text-6xl font-black text-gray-900 dark:text-white mb-4 tracking-tight">Espace Formation</h2>
          <p className="text-gray-600 dark:text-gray-400 text-xl font-medium">Bienvenue dans votre espace membre. Profitez de nos ressources exclusives.</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-[#00209F] dark:bg-blue-900/40 p-8 rounded-[2.5rem] text-white border border-blue-400/20 shadow-2xl relative overflow-hidden group"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-32 -mt-32 group-hover:scale-150 transition-transform duration-1000" />
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="text-left space-y-2">
              <h3 className="text-2xl font-black">Dossier de Ressources</h3>
              <p className="opacity-70 font-medium">Accédez à tous les fichiers, guides et outils de formation.</p>
            </div>
            <a 
              href="https://drive.google.com/drive/folders/1nfce9qLmsMsDofygvkwBOq1q4jO8hMd4"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white text-[#00209F] px-8 py-4 rounded-2xl font-black text-lg hover:shadow-xl hover:scale-105 transition-all flex items-center gap-3"
            >
              <Upload size={24} />
              Ouvrir le Drive
            </a>
          </div>
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="relative max-w-xl mx-auto"
        >
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={24} />
          <input 
            type="text" 
            placeholder="Rechercher une formation..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-14 pr-6 py-5 bg-white dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-[2rem] shadow-xl outline-none transition-all font-bold text-lg dark:text-white"
          />
        </motion.div>
      </div>

      {filteredVideos.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 p-20 rounded-[3rem] text-center border border-gray-100 dark:border-gray-800 shadow-sm">
          <p className="text-gray-400 dark:text-gray-500 font-black text-2xl uppercase tracking-widest">Aucune formation trouvée</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {filteredVideos.map((video, idx) => (
            <motion.div 
              key={video.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              whileHover={{ y: -10 }}
              className="bg-white dark:bg-gray-900 rounded-[2.5rem] shadow-xl hover:shadow-2xl transition-all overflow-hidden border border-gray-100 dark:border-gray-800 group"
            >
              <div className="relative aspect-video bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <img 
                  src={video.thumbnailUrl || `https://picsum.photos/seed/${video.id}/640/360`} 
                  alt="" 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <motion.div 
                    whileHover={{ scale: 1.2 }}
                    className="w-20 h-20 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center shadow-2xl"
                  >
                    <Video className="text-[#00209F] dark:text-blue-400 ml-1" size={36} />
                  </motion.div>
                </div>
              </div>
              <div className="p-8">
                <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-3 leading-tight">{video.title}</h3>
                <p className="text-gray-500 dark:text-gray-400 font-medium line-clamp-2 mb-6 leading-relaxed">{video.description}</p>
                <motion.a 
                  whileHover={{ x: 5 }}
                  href={video.videoUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 text-[#00209F] dark:text-blue-400 font-black text-lg group/link"
                >
                  Regarder la vidéo 
                  <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center group-hover/link:bg-[#00209F] dark:group-hover/link:bg-blue-600 group-hover/link:text-white transition-colors">
                    <ChevronRight size={20} />
                  </div>
                </motion.a>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

const SupportView = ({ user }: { user: User | null }) => {
  const [messages, setMessages] = useState<{ role: 'user' | 'bot', text: string }[]>([
    { role: 'bot', text: "Bonjour ! Je suis votre assistant ZOOM HAÏTI. Comment puis-je vous aider aujourd'hui ?" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showTicketForm, setShowTicketForm] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setInput('');
    setLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          { role: 'user', parts: [{ text: `Tu es l'assistant de ZOOM HAÏTI, une plateforme de recharge (MonCash, NatCash, PayPal, etc.) et de formation en Haïti. Réponds de manière concise et utile en français. Si tu ne peux pas aider, suggère de laisser un ticket de support. Message de l'utilisateur: ${userMessage}` }] }
        ]
      });

      const botText = response.text || "Je suis désolé, je n'ai pas pu traiter votre demande. Veuillez réessayer ou laisser un ticket de support.";
      setMessages(prev => [...prev, { role: 'bot', text: botText }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'bot', text: "Une erreur est survenue lors de la communication avec l'assistant. Veuillez laisser un ticket de support si le problème persiste." }]);
    } finally {
      setLoading(false);
    }
  };

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !ticketSubject || !ticketMessage) return;

    setSubmittingTicket(true);
    try {
      await addDoc(collection(db, 'tickets'), {
        userId: user.uid,
        userEmail: user.email,
        subject: ticketSubject,
        message: ticketMessage,
        status: 'open',
        createdAt: serverTimestamp()
      });
      alert("Votre ticket a été envoyé avec succès ! Notre équipe vous répondra bientôt.");
      setShowTicketForm(false);
      setTicketSubject('');
      setTicketMessage('');
    } catch (err) {
      console.error(err);
      alert("Une erreur est survenue lors de l'envoi du ticket.");
    } finally {
      setSubmittingTicket(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-4xl font-black text-gray-900 dark:text-white">Assistant IA & Support</h2>
        <button 
          onClick={() => setShowTicketForm(!showTicketForm)}
          className="flex items-center gap-2 px-6 py-3 bg-blue-50 dark:bg-blue-900/30 text-[#00209F] dark:text-blue-400 rounded-2xl font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-all"
        >
          <Ticket size={20} />
          {showTicketForm ? "Retour au Chat" : "Laisser un Ticket"}
        </button>
      </div>

      {!showTicketForm ? (
        <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden flex flex-col h-[600px]">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.map((m, i) => (
              <div key={i} className={cn("flex", m.role === 'user' ? "justify-end" : "justify-start")}>
                <div className={cn(
                  "max-w-[80%] p-4 rounded-2xl font-medium",
                  m.role === 'user' 
                    ? "bg-[#00209F] text-white rounded-tr-none" 
                    : "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-tl-none"
                )}>
                  {m.role === 'bot' && <Bot size={16} className="mb-2 opacity-50" />}
                  <div className="markdown-body">
                    <Markdown>{m.text}</Markdown>
                  </div>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-2xl rounded-tl-none">
                  <Loader2 className="animate-spin text-[#00209F] dark:text-blue-400" size={20} />
                </div>
              </div>
            )}
          </div>
          <form onSubmit={handleSendMessage} className="p-4 bg-gray-50 dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700 flex gap-2">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Posez votre question..."
              className="flex-1 px-6 py-4 bg-white dark:bg-gray-900 rounded-2xl outline-none border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 font-bold dark:text-white"
            />
            <button 
              type="submit"
              disabled={loading}
              className="w-14 h-14 bg-[#00209F] dark:bg-blue-600 text-white rounded-2xl flex items-center justify-center hover:bg-blue-800 dark:hover:bg-blue-700 transition-all disabled:opacity-50 shadow-lg"
            >
              <Send size={24} />
            </button>
          </form>
        </div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] shadow-2xl border border-gray-100 dark:border-gray-800"
        >
          <h3 className="text-2xl font-black mb-6 dark:text-white">Ouvrir un Ticket de Support</h3>
          <form onSubmit={submitTicket} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Sujet</label>
              <input 
                type="text" 
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="Ex: Problème de recharge MonCash"
                className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-2xl outline-none font-bold dark:text-white"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Message</label>
              <textarea 
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                placeholder="Décrivez votre problème en détail..."
                className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800 border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 rounded-2xl outline-none font-bold dark:text-white h-40"
                required
              />
            </div>
            <button 
              type="submit"
              disabled={submittingTicket}
              className="w-full bg-[#00209F] dark:bg-blue-600 text-white py-5 rounded-2xl font-black text-xl hover:bg-blue-800 dark:hover:bg-blue-700 transition-all shadow-xl disabled:opacity-50"
            >
              {submittingTicket ? <Loader2 className="animate-spin mx-auto" /> : "Envoyer le Ticket"}
            </button>
          </form>
        </motion.div>
      )}
    </div>
  );
};

const AdminView = () => {
  const [requests, setRequests] = useState<TopupRequest[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [trainingRequests, setTrainingRequests] = useState<TrainingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [newVideo, setNewVideo] = useState({ title: '', description: '', videoUrl: '', thumbnailUrl: '' });
  const [activeTab, setActiveTab] = useState<'requests' | 'videos' | 'tickets' | 'training'>('requests');
  const [requestPage, setRequestPage] = useState(1);
  const [ticketPage, setTicketPage] = useState(1);
  const [trainingPage, setTrainingPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const qTopups = query(collection(db, 'topups'), orderBy('createdAt', 'desc'));
    const unsubscribeTopups = onSnapshot(qTopups, (snapshot) => {
      setRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TopupRequest)));
      setLoading(false);
    });

    const qTickets = query(collection(db, 'tickets'), orderBy('createdAt', 'desc'));
    const unsubscribeTickets = onSnapshot(qTickets, (snapshot) => {
      setTickets(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Ticket)));
    });

    const qTraining = query(collection(db, 'training_requests'), orderBy('createdAt', 'desc'));
    const unsubscribeTraining = onSnapshot(qTraining, (snapshot) => {
      setTrainingRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TrainingRequest)));
    });

    return () => {
      unsubscribeTopups();
      unsubscribeTickets();
      unsubscribeTraining();
    };
  }, []);

  const updateTrainingStatus = async (id: string, status: string) => {
    setUpdatingId(id);
    try {
      const reqDoc = trainingRequests.find(r => r.id === id);
      if (!reqDoc) return;

      await setDoc(doc(db, 'training_requests', id), { status }, { merge: true });
      
      if (status === 'completed') {
        await setDoc(doc(db, 'training_access', reqDoc.userId), {
          userId: reqDoc.userId,
          userEmail: reqDoc.userEmail,
          registeredAt: serverTimestamp()
        });
      }

      const title = status === 'completed' ? "Formation Activée !" : "Inscription Refusée";
      const message = status === 'completed' 
        ? "Votre accès à l'espace formation a été activé. Bienvenue !"
        : "Votre demande d'inscription à la formation a été rejetée. Veuillez vérifier votre preuve de paiement.";
      
      await addDoc(collection(db, 'notifications'), {
        userId: reqDoc.userId,
        title,
        message,
        type: status === 'completed' ? 'success' : 'error',
        read: false,
        createdAt: serverTimestamp()
      });

      setSuccessMessage(`Statut formation mis à jour : ${status === 'completed' ? 'Validé' : 'Rejeté'}`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    setUpdatingId(id);
    try {
      const reqDoc = requests.find(r => r.id === id);
      if (!reqDoc) return;

      await setDoc(doc(db, 'topups', id), { status }, { merge: true });
      
      // Send notification
      const title = status === 'completed' ? "Recharge Réussie !" : "Recharge Rejetée";
      const message = status === 'completed' 
        ? `Votre recharge de ${reqDoc.amountGDS.toFixed(2)} GDS a été traitée avec succès.`
        : `Votre demande de recharge a été rejetée. Veuillez contacter le support pour plus d'informations.`;
      
      await addDoc(collection(db, 'notifications'), {
        userId: (reqDoc as any).userId,
        title,
        message,
        type: status === 'completed' ? 'success' : 'error',
        read: false,
        createdAt: serverTimestamp()
      });

      // Handle referral bonus if completed and first time
      if (status === 'completed') {
        const userRef = doc(db, 'users', (reqDoc as any).userId);
        const userSnap = await getDoc(userRef);
        const userData = userSnap.data() as UserProfile;

        // Check if this is the first successful topup
        const q = query(collection(db, 'topups'), where('userId', '==', (reqDoc as any).userId), where('status', '==', 'completed'));
        const topupsSnap = await getDocs(q);

        if (topupsSnap.size === 1) { // This is the first one
          // Give welcome bonus to user
          const welcomeBonus = 50; // 50 GDS welcome bonus
          await setDoc(userRef, { 
            balance: (userData.balance || 0) + welcomeBonus,
            hasReceivedWelcomeBonus: true 
          }, { merge: true });

          // Give referral bonus to referrer
          if (userData.referredBy) {
            const referrerRef = doc(db, 'users', userData.referredBy);
            const referrerSnap = await getDoc(referrerRef);
            if (referrerSnap.exists()) {
              const referrerData = referrerSnap.data() as UserProfile;
              const bonus = reqDoc.amountGDS * 0.05;
              await setDoc(referrerRef, { balance: (referrerData.balance || 0) + bonus }, { merge: true });
              
              // Notify referrer
              await addDoc(collection(db, 'notifications'), {
                userId: userData.referredBy,
                title: "Bonus de Parrainage !",
                message: `Vous avez reçu un bonus de ${bonus.toFixed(2)} GDS grâce à la première recharge de votre ami.`,
                type: 'success',
                read: false,
                createdAt: serverTimestamp()
              });
            }
          }
        }
      }
      setSuccessMessage(`Statut mis à jour : ${status === 'completed' ? 'Validé' : 'Rejeté'}`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  const closeTicket = async (id: string) => {
    setUpdatingId(id);
    try {
      await setDoc(doc(db, 'tickets', id), { status: 'closed' }, { merge: true });
      setSuccessMessage("Ticket fermé !");
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  const addVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'training'), newVideo);
      setNewVideo({ title: '', description: '', videoUrl: '', thumbnailUrl: '' });
      alert("Vidéo ajoutée !");
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin text-[#00209F] dark:text-blue-400" size={40} /></div>;

  return (
    <div className="max-w-6xl mx-auto space-y-12 relative">
      <AnimatePresence>
        {successMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-green-600 text-white px-6 py-3 rounded-full shadow-2xl font-bold flex items-center gap-2"
          >
            <CheckCircle2 size={20} />
            {successMessage}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-wrap gap-4 mb-8">
        {[
          { id: 'requests', label: 'Recharges', icon: CreditCard },
          { id: 'training', label: 'Inscriptions Formation', icon: Zap },
          { id: 'tickets', label: 'Tickets Support', icon: Ticket },
          { id: 'videos', label: 'Formations', icon: Video },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex items-center gap-2 px-6 py-3 rounded-2xl font-black transition-all",
              activeTab === tab.id 
                ? "bg-[#00209F] text-white shadow-lg scale-105" 
                : "bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800"
            )}
          >
            <tab.icon size={20} />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'training' && (
        <section className="space-y-6">
          <h2 className="text-3xl font-black text-gray-900 dark:text-white">Inscriptions à la Formation</h2>
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-800">
                  <tr>
                    <th className="px-6 py-4 font-bold text-gray-700 dark:text-gray-300">Utilisateur</th>
                    <th className="px-6 py-4 font-bold text-gray-700 dark:text-gray-300">Méthode</th>
                    <th className="px-6 py-4 font-bold text-gray-700 dark:text-gray-300">Téléphone</th>
                    <th className="px-6 py-4 font-bold text-gray-700 dark:text-gray-300">Preuve</th>
                    <th className="px-6 py-4 font-bold text-gray-700 dark:text-gray-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {trainingRequests.slice((trainingPage - 1) * itemsPerPage, trainingPage * itemsPerPage).map((req) => (
                    <tr key={req.id} className="dark:text-gray-300">
                      <td className="px-6 py-4">
                        <div className="font-bold dark:text-white">{req.userEmail}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{req.createdAt?.toDate().toLocaleString()}</div>
                      </td>
                      <td className="px-6 py-4 font-medium">{req.method}</td>
                      <td className="px-6 py-4 font-bold dark:text-white">{req.phoneNumber}</td>
                      <td className="px-6 py-4">
                        {req.proofBase64 && (
                          <button 
                            onClick={() => window.open(req.proofBase64)}
                            className="text-[#00209F] dark:text-blue-400 hover:underline text-sm font-bold"
                          >
                            Voir Preuve
                          </button>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {req.status === 'pending' ? (
                          <div className="flex gap-2">
                            <button 
                              onClick={() => updateTrainingStatus(req.id, 'completed')}
                              disabled={updatingId === req.id}
                              className="p-2 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-lg hover:bg-green-200 dark:hover:bg-green-900/50 disabled:opacity-50"
                            >
                              {updatingId === req.id ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />}
                            </button>
                            <button 
                              onClick={() => updateTrainingStatus(req.id, 'rejected')}
                              disabled={updatingId === req.id}
                              className="p-2 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50 disabled:opacity-50"
                            >
                              {updatingId === req.id ? <Loader2 className="animate-spin" size={18} /> : <X size={18} />}
                            </button>
                          </div>
                        ) : (
                          <span className={cn(
                            "text-sm font-bold uppercase tracking-widest",
                            req.status === 'completed' ? "text-green-600" : "text-red-600"
                          )}>
                            {req.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination 
              currentPage={trainingPage}
              totalItems={trainingRequests.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setTrainingPage}
            />
          </div>
        </section>
      )}

      {activeTab === 'requests' && (
        <section className="space-y-6">
          <h2 className="text-3xl font-black text-gray-900 dark:text-white">Gestion des Recharges</h2>
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-800">
                  <tr>
                    <th className="px-6 py-4 font-bold text-gray-700 dark:text-gray-300">Utilisateur</th>
                    <th className="px-6 py-4 font-bold text-gray-700 dark:text-gray-300">Service</th>
                    <th className="px-6 py-4 font-bold text-gray-700 dark:text-gray-300">Montant</th>
                    <th className="px-6 py-4 font-bold text-gray-700 dark:text-gray-300">Méthode</th>
                    <th className="px-6 py-4 font-bold text-gray-700 dark:text-gray-300">Preuve</th>
                    <th className="px-6 py-4 font-bold text-gray-700 dark:text-gray-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {requests.slice((requestPage - 1) * itemsPerPage, requestPage * itemsPerPage).map((req) => (
                    <tr key={req.id} className="dark:text-gray-300">
                      <td className="px-6 py-4">
                        <div className="font-bold dark:text-white">{(req as any).userEmail}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{req.phoneNumber}</div>
                      </td>
                      <td className="px-6 py-4 font-medium">{req.service}</td>
                      <td className="px-6 py-4 font-bold dark:text-white">{req.amountGDS.toFixed(2)} GDS</td>
                      <td className="px-6 py-4 font-medium">{req.method}</td>
                      <td className="px-6 py-4">
                        {(req as any).proofBase64 && (
                          <button 
                            onClick={() => window.open((req as any).proofBase64)}
                            className="text-[#00209F] dark:text-blue-400 hover:underline text-sm font-bold"
                          >
                            Voir Preuve
                          </button>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button 
                            onClick={() => updateStatus(req.id, 'completed')}
                            disabled={updatingId === req.id}
                            className="p-2 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-lg hover:bg-green-200 dark:hover:bg-green-900/50 disabled:opacity-50"
                          >
                            {updatingId === req.id ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />}
                          </button>
                          <button 
                            onClick={() => updateStatus(req.id, 'rejected')}
                            disabled={updatingId === req.id}
                            className="p-2 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50 disabled:opacity-50"
                          >
                            {updatingId === req.id ? <Loader2 className="animate-spin" size={18} /> : <X size={18} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination 
            currentPage={requestPage}
            totalItems={requests.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setRequestPage}
          />
        </section>
      )}

      {activeTab === 'tickets' && (
        <section className="space-y-6">
          <h2 className="text-3xl font-black text-gray-900 dark:text-white">Tickets Support</h2>
          <div className="grid grid-cols-1 gap-6">
            {tickets.slice((ticketPage - 1) * itemsPerPage, ticketPage * itemsPerPage).map((ticket) => (
              <div key={ticket.id} className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className={cn(
                      "px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest mb-2 inline-block",
                      ticket.status === 'open' ? "bg-blue-100 text-blue-600" : "bg-gray-100 text-gray-600"
                    )}>
                      {ticket.status}
                    </span>
                    <h3 className="text-xl font-black dark:text-white">{ticket.subject}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 font-bold">{ticket.userEmail}</p>
                  </div>
                  {ticket.status === 'open' && (
                    <button 
                      onClick={() => closeTicket(ticket.id)}
                      disabled={updatingId === ticket.id}
                      className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-xl font-bold hover:bg-gray-200 dark:hover:bg-gray-700 transition-all disabled:opacity-50"
                    >
                      {updatingId === ticket.id ? <Loader2 className="animate-spin" size={18} /> : "Fermer le Ticket"}
                    </button>
                  )}
                </div>
                <p className="text-gray-600 dark:text-gray-300 font-medium bg-gray-50 dark:bg-gray-800/50 p-4 rounded-2xl italic">
                  "{ticket.message}"
                </p>
                <div className="text-xs text-gray-400 font-bold">
                  {ticket.createdAt?.toDate().toLocaleString()}
                </div>
              </div>
            ))}
            {tickets.length === 0 && (
              <div className="text-center py-12 text-gray-500 font-bold">Aucun ticket pour le moment.</div>
            )}
          </div>
          <Pagination 
            currentPage={ticketPage}
            totalItems={tickets.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setTicketPage}
          />
        </section>
      )}

      {activeTab === 'videos' && (
        <section className="space-y-6">
          <h2 className="text-3xl font-black text-gray-900 dark:text-white">Ajouter une Formation</h2>
          <form onSubmit={addVideo} className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 grid grid-cols-1 md:grid-cols-2 gap-6">
            <input 
              placeholder="Titre" 
              value={newVideo.title}
              onChange={e => setNewVideo({...newVideo, title: e.target.value})}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl outline-none border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 dark:text-white font-bold"
              required
            />
            <input 
              placeholder="URL Vidéo (Google Drive / YouTube)" 
              value={newVideo.videoUrl}
              onChange={e => setNewVideo({...newVideo, videoUrl: e.target.value})}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl outline-none border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 dark:text-white font-bold"
              required
            />
            <input 
              placeholder="URL Thumbnail" 
              value={newVideo.thumbnailUrl}
              onChange={e => setNewVideo({...newVideo, thumbnailUrl: e.target.value})}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl outline-none border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 dark:text-white font-bold"
            />
            <textarea 
              placeholder="Description" 
              value={newVideo.description}
              onChange={e => setNewVideo({...newVideo, description: e.target.value})}
              className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl outline-none border-2 border-transparent focus:border-[#00209F] dark:focus:border-blue-500 dark:text-white font-bold md:col-span-2"
            />
            <button type="submit" className="bg-[#00209F] dark:bg-blue-600 text-white py-4 rounded-xl font-bold md:col-span-2 hover:bg-blue-800 dark:hover:bg-blue-700 transition-all">
              Ajouter la Vidéo
            </button>
          </form>
        </section>
      )}
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [view, setView] = useState<View>('home');
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      return (saved as 'light' | 'dark') || 'light';
    }
    return 'light';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const userRef = doc(db, 'users', u.uid);
        const userSnap = await getDoc(userRef);
        
        if (!userSnap.exists()) {
          const newProfile: UserProfile = {
            uid: u.uid,
            email: u.email || '',
            role: 'user',
            balance: 0,
            referralCode: Math.random().toString(36).substring(2, 8).toUpperCase()
          };
          await setDoc(userRef, newProfile);
          setProfile(newProfile);
        } else {
          // Listen to profile changes
          onSnapshot(userRef, (snap) => {
            setProfile(snap.data() as UserProfile);
          });
        }
      } else {
        setProfile(null);
      }
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = () => setView('auth');

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader2 className="animate-spin text-[#00209F] dark:text-blue-400" size={48} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 font-sans text-gray-900 dark:text-gray-100 transition-colors">
      <Navbar 
        user={user} 
        profile={profile}
        currentView={view} 
        setView={setView} 
        onLogin={handleLogin} 
        onLogout={handleLogout}
        theme={theme}
        toggleTheme={toggleTheme}
      />

      <main className="py-12 px-4 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Hero onStart={() => setView('topup')} onSupport={() => setView('support')} />
              
              {/* Features Section */}
              <div className="max-w-7xl mx-auto mt-32 space-y-24">
                <div className="text-center space-y-4">
                  <h2 className="text-4xl md:text-6xl font-black text-gray-900 dark:text-white tracking-tight">Pourquoi nous choisir ?</h2>
                  <p className="text-xl text-gray-500 dark:text-gray-400 font-medium max-w-2xl mx-auto">La solution fintech la plus complète pour vos besoins financiers vers Haïti.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {[
                    { title: "Vitesse Éclair", desc: "Traitement automatisé en moins de 15 minutes, 24h/24.", icon: Zap, color: "bg-blue-50 dark:bg-blue-900/30 text-[#00209F] dark:text-blue-400" },
                    { title: "Sécurité Bancaire", desc: "Vos transactions sont protégées par un cryptage de bout en bout.", icon: ShieldCheck, color: "bg-green-50 dark:bg-green-900/30 text-green-600" },
                    { title: "Support IA & Humain", desc: "Un assistant intelligent et une équipe dédiée sur WhatsApp.", icon: Bot, color: "bg-purple-50 dark:bg-purple-900/30 text-purple-600" }
                  ].map((f, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.1 }}
                      className="group bg-white dark:bg-gray-900 p-10 rounded-[2.5rem] shadow-xl hover:shadow-2xl transition-all border border-gray-100 dark:border-gray-800 relative overflow-hidden"
                    >
                      <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform", f.color)}>
                        <f.icon size={32} />
                      </div>
                      <h3 className="text-2xl font-black mb-4 dark:text-white">{f.title}</h3>
                      <p className="text-gray-600 dark:text-gray-400 font-medium leading-relaxed">{f.desc}</p>
                      <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-gray-50 dark:bg-gray-800 rounded-full opacity-50 group-hover:scale-150 transition-transform -z-10" />
                    </motion.div>
                  ))}
                </div>

                {/* Testimonials */}
                <div className="space-y-12">
                  <div className="text-center space-y-4">
                    <h2 className="text-4xl md:text-6xl font-black text-gray-900 dark:text-white">Ce que disent nos clients</h2>
                    <p className="text-gray-500 dark:text-gray-400 font-medium text-lg">Rejoignez des milliers d'utilisateurs satisfaits.</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {[
                      {
                        name: "Jean-Pierre D.",
                        role: "Entrepreneur",
                        text: "ZOOM HAÏTI a révolutionné ma façon de gérer mes transactions vers Haïti. C'est rapide, fiable et le service client est exceptionnel.",
                        avatar: "https://i.pravatar.cc/150?u=jp"
                      },
                      {
                        name: "Marie L.",
                        role: "Étudiante",
                        text: "J'utilise ZOOM HAÏTI pour recharger mon compte PayPal et suivre des formations. C'est le meilleur service que j'ai trouvé jusqu'à présent.",
                        avatar: "https://i.pravatar.cc/150?u=ml"
                      },
                      {
                        name: "Robert S.",
                        role: "Particulier",
                        text: "Le transfert vers la Caraïbe est un jeu d'enfant. Je recommande vivement ZOOM HAÏTI à tous mes amis.",
                        avatar: "https://i.pravatar.cc/150?u=rs"
                      }
                    ].map((t, i) => (
                      <motion.div 
                        key={i}
                        whileHover={{ y: -10 }}
                        className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] shadow-xl border border-gray-100 dark:border-gray-800 space-y-6 relative group"
                      >
                        <div className="flex items-center gap-4">
                          <img src={t.avatar} alt={t.name} className="w-16 h-16 rounded-2xl object-cover shadow-lg" referrerPolicy="no-referrer" />
                          <div>
                            <h4 className="font-black text-gray-900 dark:text-white">{t.name}</h4>
                            <p className="text-sm text-[#00209F] dark:text-blue-400 font-bold">{t.role}</p>
                          </div>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400 font-medium italic leading-relaxed">"{t.text}"</p>
                        <div className="flex text-yellow-400">
                          {[1, 2, 3, 4, 5].map(s => <Zap key={s} size={16} fill="currentColor" />)}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* How it works */}
                <div className="bg-[#00209F] rounded-[3rem] p-12 md:p-20 text-white relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl -mr-48 -mt-48" />
                  <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                    <div className="space-y-8">
                      <h2 className="text-4xl md:text-6xl font-black leading-tight">Comment ça marche ?</h2>
                      <div className="space-y-6">
                        {[
                          { step: "01", title: "Choisissez votre service", desc: "Sélectionnez Recharge, Transfert ou Formation." },
                          { step: "02", title: "Remplissez le formulaire", desc: "Entrez les détails nécessaires pour votre transaction." },
                          { step: "03", title: "Effectuez le paiement", desc: "Payez en toute sécurité via MonCash ou NatCash." },
                          { step: "04", title: "Recevez vos fonds", desc: "Votre transaction est traitée instantanément." }
                        ].map((s, i) => (
                          <div key={i} className="flex gap-6">
                            <span className="text-3xl font-black opacity-30">{s.step}</span>
                            <div>
                              <h4 className="text-xl font-black mb-1">{s.title}</h4>
                              <p className="opacity-70 font-medium">{s.desc}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-xl rounded-[2rem] p-8 border border-white/20">
                      <div className="space-y-6">
                        <div className="flex justify-between items-center">
                          <span className="font-black text-xl">Dernière Transaction</span>
                          <span className="bg-green-500 text-xs font-black px-3 py-1 rounded-full uppercase">Succès</span>
                        </div>
                        <div className="space-y-4">
                          <div className="flex justify-between opacity-70 font-bold">
                            <span>Montant</span>
                            <span>$100.00 USD</span>
                          </div>
                          <div className="flex justify-between opacity-70 font-bold">
                            <span>Reçu</span>
                            <span>14,500.00 GDS</span>
                          </div>
                          <div className="h-px bg-white/20" />
                          <div className="flex justify-between font-black text-2xl">
                            <span>Total</span>
                            <span>15,950.00 GDS</span>
                          </div>
                        </div>
                        <div className="w-full bg-white text-[#00209F] py-4 rounded-xl font-black text-center shadow-lg">
                          Transaction Vérifiée
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'topup' && (
            <motion.div
              key="topup"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <TopupForm user={user} onComplete={() => setView('history')} />
            </motion.div>
          )}

          {view === 'transfer' && (
            <motion.div
              key="transfer"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <TransferView user={user} profile={profile} />
            </motion.div>
          )}

          {view === 'training' && (
            <motion.div
              key="training"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
            >
              <TrainingView user={user} profile={profile} />
            </motion.div>
          )}

          {view === 'support' && (
            <motion.div
              key="support"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
            >
              <SupportView user={user} />
            </motion.div>
          )}

          {view === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
            >
              <HistoryView user={user} />
            </motion.div>
          )}

          {view === 'notifications' && (
            <motion.div
              key="notifications"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
            >
              <NotificationsView user={user} />
            </motion.div>
          )}

          {view === 'profile' && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
            >
              <ProfileView user={user} profile={profile} />
            </motion.div>
          )}

          {view === 'admin' && user?.email === "jsdea062@gmail.com" && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
            >
              <AdminView />
            </motion.div>
          )}

          {view === 'auth' && (
            <motion.div
              key="auth"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <AuthView onComplete={() => setView('home')} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 py-12 mt-20 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-6">
            <span className="text-xl font-black tracking-tighter text-[#00209F] dark:text-blue-400">
              ZOOM <span className="text-[#D21034]">HAÏTI</span>
            </span>
          </div>
          <p className="text-gray-500 dark:text-gray-400 font-medium mb-4">
            © 2026 ZOOM HAÏTI. Tous droits réservés. <br />
            Fièrement au service de la communauté haïtienne.
          </p>
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 mb-8 text-gray-500 dark:text-gray-400 font-bold">
            <div className="flex items-center gap-2">
              <Phone size={18} className="text-[#00209F] dark:text-blue-400" />
              <span>+(509) 4790 0856</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail size={18} className="text-[#00209F] dark:text-blue-400" />
              <span>zoomht@gmail.com</span>
            </div>
          </div>
          <div className="flex justify-center gap-6">
            <a href="#" className="text-gray-400 dark:text-gray-500 hover:text-[#00209F] dark:hover:text-blue-400 transition-colors">Conditions</a>
            <a href="#" className="text-gray-400 dark:text-gray-500 hover:text-[#00209F] dark:hover:text-blue-400 transition-colors">Confidentialité</a>
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} className="text-gray-400 dark:text-gray-500 hover:text-green-500 transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
