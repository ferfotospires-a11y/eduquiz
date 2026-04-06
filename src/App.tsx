import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  Trophy, 
  Zap, 
  LogOut, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  ArrowLeft,
  RotateCcw, 
  Home,
  Brain,
  Sparkles,
  Calculator,
  FlaskConical,
  Globe,
  Languages,
  Palette,
  Bell,
  User,
  WifiOff,
  Wifi,
  Music,
  Dumbbell,
  Users,
  Cross,
  Cpu,
  Clock,
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp
} from 'lucide-react';
import { AuthProvider, useAuth } from './AuthContext';
import { generateQuizQuestions, getFeedback, QuizQuestion } from './services/geminiService';
import { 
  doc, 
  setDoc, 
  collection, 
  query, 
  where, 
  orderBy, 
  getDocs, 
  addDoc 
} from 'firebase/firestore';
import { db } from './firebase';
import { cn } from './lib/utils';
import { playSound } from './lib/sounds';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  LineChart,
  Line,
  PieChart,
  Pie,
  Legend
} from 'recharts';
import { Avatar, AvatarConfig } from './components/Avatar';
import { AvatarCustomizer } from './components/AvatarCustomizer';

// --- Types ---

type AppState = 'login' | 'gender_choice' | 'dashboard' | 'quiz' | 'results';
type DashboardTab = 'overview' | 'subjects' | 'history' | 'wrongAnswers';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning';
  icon?: React.ReactNode;
}

interface Subject {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
}

interface QuizAttempt {
  id: string;
  userId: string;
  subjectId: string;
  subjectName: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  durationSeconds: number;
  typeStats?: { [type: string]: { correct: number, total: number } };
  completedAt: any;
}

const SUBJECTS: Subject[] = [
  { id: 'portugues', name: 'Português', icon: <Languages className="w-6 h-6" />, color: 'bg-red-500' },
  { id: 'matematica', name: 'Matemática', icon: <Calculator className="w-6 h-6" />, color: 'bg-blue-500' },
  { id: 'ingles', name: 'Inglês', icon: <BookOpen className="w-6 h-6" />, color: 'bg-purple-500' },
  { id: 'historia', name: 'História e Geografia de Portugal', icon: <Globe className="w-6 h-6" />, color: 'bg-amber-500' },
  { id: 'ciencias', name: 'Ciências Naturais', icon: <FlaskConical className="w-6 h-6" />, color: 'bg-green-500' },
  { id: 'ev', name: 'Educação Visual', icon: <Palette className="w-6 h-6" />, color: 'bg-orange-500' },
  { id: 'et', name: 'Educação Tecnológica', icon: <Cpu className="w-6 h-6" />, color: 'bg-slate-500' },
  { id: 'em', name: 'Educação Musical', icon: <Music className="w-6 h-6" />, color: 'bg-indigo-500' },
  { id: 'ef', name: 'Educação Física', icon: <Dumbbell className="w-6 h-6" />, color: 'bg-emerald-500' },
  { id: 'cidadania', name: 'Cidadania e Desenvolvimento', icon: <Users className="w-6 h-6" />, color: 'bg-cyan-500' },
  { id: 'emrc', name: 'EMRC', icon: <Cross className="w-6 h-6" />, color: 'bg-yellow-500' },
];

const getThemeColors = (gender: 'boy' | 'girl' | undefined, level: number) => {
  if (!gender) return { primary: 'indigo-600', secondary: 'indigo-500', bg: 'slate-50', text: 'slate-900' };
  
  if (gender === 'boy') {
    if (level <= 3) return { primary: 'blue-400', secondary: 'blue-300', bg: 'blue-50', text: 'blue-900', accent: 'blue-200' };
    if (level <= 6) return { primary: 'cyan-500', secondary: 'blue-500', bg: 'cyan-50', text: 'cyan-900', accent: 'cyan-200' };
    if (level <= 10) return { primary: 'indigo-600', secondary: 'purple-600', bg: 'indigo-50', text: 'indigo-900', accent: 'indigo-200' };
    return { primary: 'blue-900', secondary: 'cyan-400', bg: 'slate-900', text: 'white', accent: 'cyan-900' };
  } else {
    if (level <= 3) return { primary: 'pink-400', secondary: 'pink-300', bg: 'pink-50', text: 'pink-900', accent: 'pink-200' };
    if (level <= 6) return { primary: 'fuchsia-500', secondary: 'pink-500', bg: 'fuchsia-50', text: 'fuchsia-900', accent: 'fuchsia-200' };
    if (level <= 10) return { primary: 'rose-500', secondary: 'violet-500', bg: 'rose-50', text: 'rose-900', accent: 'rose-200' };
    return { primary: 'rose-700', secondary: 'amber-400', bg: 'slate-900', text: 'white', accent: 'rose-900' };
  }
};

const XP_MILESTONES = [0, 100, 250, 500, 1000, 2000, 4000, 8000, 16000, 32000];

const getLevelFromXP = (xp: number) => {
  for (let i = XP_MILESTONES.length - 1; i >= 0; i--) {
    if (xp >= XP_MILESTONES[i]) return i + 1;
  }
  return 1;
};

const getMotivationalMessage = (level: number) => {
  const messages = [
    "Estás a começar a tua jornada!",
    "Boa! Subiste para o Nível 2. Estás a tornar-te um craque!",
    "Incrível! Nível 3 alcançado. O teu cérebro está a brilhar!",
    "Fantástico! Nível 4. Já és um mestre aprendiz!",
    "Uau! Nível 5. Estás no caminho da excelência!",
    "Impressionante! Nível 6. O teu conhecimento não tem limites!",
    "Brilhante! Nível 7. Estás a dominar tudo!",
    "Épico! Nível 8. És uma lenda em formação!",
    "Lendário! Nível 9. Quase no topo do mundo!",
    "Mestre Supremo! Nível 10. És oficialmente um génio!"
  ];
  return messages[level - 1] || "Continua assim, estás a ir muito bem!";
};

// --- Components ---

const GenderChoice = ({ onSelect }: { onSelect: (gender: 'boy' | 'girl') => void }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center space-y-12">
      <div className="space-y-4">
        <h1 className="text-4xl font-black tracking-tight text-slate-900">Escolhe o teu perfil</h1>
        <p className="text-slate-500 text-lg">Personaliza a tua experiência de aprendizagem</p>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 w-full max-w-2xl px-4">
        <motion.button
          whileHover={{ scale: 1.05, y: -8 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onSelect('boy')}
          className="group relative bg-white rounded-[32px] p-8 shadow-xl border-4 border-transparent hover:border-blue-400 transition-all"
        >
          <div className="w-32 h-32 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-blue-200 transition-colors">
            <User className="w-16 h-16 text-blue-600" />
          </div>
          <h3 className="text-2xl font-bold text-blue-900">Modo Menino</h3>
          <p className="text-blue-600/60 mt-2 font-medium">Cores azuis e ciano</p>
          <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
            <CheckCircle2 className="w-8 h-8 text-blue-500" />
          </div>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05, y: -8 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onSelect('girl')}
          className="group relative bg-white rounded-[32px] p-8 shadow-xl border-4 border-transparent hover:border-pink-400 transition-all"
        >
          <div className="w-32 h-32 bg-pink-100 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-pink-200 transition-colors">
            <User className="w-16 h-16 text-pink-600" />
          </div>
          <h3 className="text-2xl font-bold text-pink-900">Modo Menina</h3>
          <p className="text-pink-600/60 mt-2 font-medium">Cores rosa e lilás</p>
          <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
            <CheckCircle2 className="w-8 h-8 text-pink-500" />
          </div>
        </motion.button>
      </div>
    </div>
  );
};

const QuizLoader = ({ subject }: { subject: Subject }) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center space-y-8">
      <div className="relative">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          className="w-32 h-32 rounded-full border-4 border-dashed border-indigo-200"
        />
        <motion.div 
          animate={{ 
            scale: [1, 1.1, 1],
            rotate: [0, 5, -5, 0]
          }}
          transition={{ duration: 2, repeat: Infinity }}
          className={cn("absolute inset-0 m-auto w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-lg", subject.color)}
        >
          {subject.icon}
        </motion.div>
        
        {[...Array(3)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ 
              opacity: [0, 1, 0],
              scale: [0.5, 1.5, 0.5],
              x: Math.cos(i * 120 * Math.PI / 180) * 60,
              y: Math.sin(i * 120 * Math.PI / 180) * 60
            }}
            transition={{ duration: 2, repeat: Infinity, delay: i * 0.6 }}
            className="absolute inset-0 m-auto w-3 h-3 bg-indigo-400 rounded-full"
          />
        ))}
      </div>
      
      <div className="space-y-3">
        <h3 className="text-2xl font-bold text-slate-800">A preparar o teu quiz de {subject.name}</h3>
        <div className="flex flex-col items-center gap-2">
          <p className="text-slate-500 animate-pulse">O motor pedagógico está a gerar perguntas personalizadas...</p>
          <div className="w-48 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <motion.div 
              initial={{ x: "-100%" }}
              animate={{ x: "100%" }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              className="w-full h-full bg-indigo-600"
            />
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-4 max-w-xs w-full">
        <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-sm">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Perguntas</p>
          <p className="text-lg font-bold text-slate-700">10</p>
        </div>
        <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-sm">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Nível</p>
          <p className="text-lg font-bold text-slate-700">6.º Ano</p>
        </div>
      </div>
    </div>
  );
};

const InfoTooltip = ({ children, content, className }: { children: React.ReactNode, content: string, className?: string }) => {
  const [show, setShow] = useState(false);
  
  return (
    <div className={cn("relative", className)} onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: 5, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.95 }}
            className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-slate-800 text-white text-xs rounded-lg shadow-xl w-48 text-center pointer-events-none font-normal normal-case tracking-normal"
          >
            {content}
            <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-slate-800" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const TypewriterMarkdown = ({ content, speed = 15 }: { content: string, speed?: number }) => {
  const [displayed, setDisplayed] = useState('');
  
  useEffect(() => {
    setDisplayed('');
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setDisplayed(content.slice(0, i));
      if (i >= content.length) {
        clearInterval(interval);
      }
    }, speed);
    return () => clearInterval(interval);
  }, [content, speed]);

  return (
    <ReactMarkdown 
      remarkPlugins={[remarkMath]} 
      rehypePlugins={[rehypeKatex]}
    >
      {displayed}
    </ReactMarkdown>
  );
};

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className, 
  disabled,
  loading
}: { 
  children: React.ReactNode; 
  onClick?: () => void; 
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  className?: string;
  disabled?: boolean;
  loading?: boolean;
}) => {
  const variants = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md',
    secondary: 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-md',
    outline: 'border-2 border-indigo-600 text-indigo-600 hover:bg-indigo-50',
    ghost: 'text-gray-600 hover:bg-gray-100',
    danger: 'bg-rose-500 text-white hover:bg-rose-600 shadow-md'
  };

  return (
    <motion.button
      whileHover={{ scale: disabled || loading ? 1 : 1.02 }}
      whileTap={{ scale: disabled || loading ? 1 : 0.98 }}
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        'px-6 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant],
        className
      )}
    >
      {loading ? (
        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
      ) : children}
    </motion.button>
  );
};

const Card = ({ children, className, onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) => (
  <div 
    onClick={onClick}
    className={cn(
      'bg-white rounded-2xl shadow-sm border border-gray-100 p-6', 
      onClick && 'cursor-pointer active:scale-[0.98] transition-transform',
      className
    )}
  >
    {children}
  </div>
);

const NotificationToast = ({ notification, onDismiss }: { notification: Notification; onDismiss: (id: string) => void }) => {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(notification.id), 5000);
    return () => clearTimeout(timer);
  }, [notification.id, onDismiss]);

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-500" />,
    info: <Sparkles className="w-5 h-5 text-indigo-500" />,
    warning: <Zap className="w-5 h-5 text-amber-500" />
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 50, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 20, scale: 0.9 }}
      className="bg-white border border-slate-100 shadow-xl rounded-2xl p-4 flex items-start gap-4 min-w-[300px] pointer-events-auto"
    >
      <div className={cn(
        "p-2 rounded-xl shrink-0",
        notification.type === 'success' ? "bg-emerald-50" :
        notification.type === 'info' ? "bg-indigo-50" : "bg-amber-50"
      )}>
        {notification.icon || icons[notification.type]}
      </div>
      <div className="flex-1">
        <h4 className="font-bold text-sm text-slate-900">{notification.title}</h4>
        <p className="text-xs text-slate-500 mt-0.5">{notification.message}</p>
      </div>
      <button 
        onClick={() => onDismiss(notification.id)}
        className="text-slate-300 hover:text-slate-500 transition-colors"
      >
        <XCircle className="w-4 h-4" />
      </button>
    </motion.div>
  );
};

const HistoryItem = ({ attempt }: { attempt: QuizAttempt }) => {
  const subject = SUBJECTS.find(s => s.id === attempt.subjectId);
  const date = attempt.completedAt?.toDate?.() || new Date();
  const formattedDate = new Intl.DateTimeFormat('pt-PT', { 
    day: '2-digit', 
    month: 'short', 
    hour: '2-digit', 
    minute: '2-digit' 
  }).format(date);

  const percentage = Math.round((attempt.score / attempt.totalQuestions) * 100);

  return (
    <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-slate-100 shadow-sm">
      <div className="flex items-center gap-3">
        <div className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0",
          subject?.color || "bg-indigo-600"
        )}>
          {subject?.icon || <BookOpen className="w-5 h-5" />}
        </div>
        <div>
          <h4 className="font-bold text-sm">{attempt.subjectName}</h4>
          <p className="text-xs text-slate-400">{formattedDate}</p>
        </div>
      </div>
      <div className="text-right">
        <span className={cn(
          "text-sm font-bold px-2 py-1 rounded-md",
          percentage >= 80 ? "bg-emerald-100 text-emerald-700" :
          percentage >= 50 ? "bg-amber-100 text-amber-700" :
          "bg-rose-100 text-rose-700"
        )}>
          {attempt.score}/{attempt.totalQuestions}
        </span>
      </div>
    </div>
  );
};

const ProgressSummary = ({ history, streak }: { history: QuizAttempt[], streak: number }) => {
  const subjectStats = SUBJECTS.map(subject => {
    const attempts = history.filter(a => a.subjectId === subject.id);
    const avgScore = attempts.length > 0 
      ? Math.round((attempts.reduce((acc, curr) => acc + (curr.score / curr.totalQuestions), 0) / attempts.length) * 100)
      : 0;
    const totalTime = attempts.reduce((acc, curr) => acc + (curr.durationSeconds || 0), 0);
    return {
      name: subject.name,
      score: avgScore,
      attemptsCount: attempts.length,
      timeSpent: Math.round(totalTime / 60), // in minutes
      color: subject.color
    };
  }).filter(s => s.attemptsCount > 0);

  const timeSeriesData = [...history].reverse().map(attempt => ({
    date: attempt.completedAt?.toDate?.() ? new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: 'short' }).format(attempt.completedAt.toDate()) : 'N/A',
    correct: attempt.correctAnswers || 0,
    incorrect: attempt.incorrectAnswers || 0,
  })).slice(-10); // Last 10 attempts

  const totalCorrect = history.reduce((acc, curr) => acc + (curr.correctAnswers || 0), 0);
  const totalIncorrect = history.reduce((acc, curr) => acc + (curr.incorrectAnswers || 0), 0);
  
  const typeAggregates: { [type: string]: { correct: number, total: number } } = {};
  history.forEach(attempt => {
    if (attempt.typeStats) {
      Object.entries(attempt.typeStats).forEach(([type, stats]) => {
        if (!typeAggregates[type]) typeAggregates[type] = { correct: 0, total: 0 };
        typeAggregates[type].correct += stats.correct;
        typeAggregates[type].total += stats.total;
      });
    }
  });

  const typeStatsData = Object.entries(typeAggregates).map(([type, stats]) => ({
    name: type.charAt(0).toUpperCase() + type.slice(1),
    score: Math.round((stats.correct / stats.total) * 100),
  }));

  const pieData = [
    { name: 'Corretas', value: totalCorrect, fill: '#22c55e' },
    { name: 'Incorretas', value: totalIncorrect, fill: '#ef4444' },
  ];

  const colorMap: Record<string, string> = {
    'bg-blue-500': '#3b82f6',
    'bg-green-500': '#22c55e',
    'bg-amber-500': '#f59e0b',
    'bg-red-500': '#ef4444',
    'bg-purple-500': '#a855f7',
    'bg-orange-500': '#f97316',
    'bg-slate-500': '#64748b',
    'bg-indigo-500': '#6366f1',
    'bg-emerald-500': '#10b981',
    'bg-cyan-500': '#06b6d4',
    'bg-yellow-500': '#eab308',
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 flex flex-col min-h-[350px]">
          <InfoTooltip content="A tua pontuação média em cada disciplina." className="w-fit">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 cursor-help">
              <Trophy className="w-5 h-5 text-amber-500" />
              Desempenho por Disciplina
            </h3>
          </InfoTooltip>
          {subjectStats.length > 0 ? (
            <div className="flex-1 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectStats} layout="vertical" margin={{ left: 0, right: 30, top: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    width={100} 
                    axisLine={false} 
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 600, fill: '#64748b' }}
                  />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    formatter={(value: number) => [`${value}%`, 'Média']}
                  />
                  <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={20}>
                    {subjectStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={colorMap[entry.color] || '#6366f1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400">
              <Sparkles className="w-8 h-8 mb-2 opacity-20" />
              <p className="text-sm">Completa quizzes para veres o teu progresso!</p>
            </div>
          )}
        </Card>

        <Card className="p-6 flex flex-col min-h-[350px]">
          <InfoTooltip content="O tempo total que dedicaste a cada disciplina em minutos." className="w-fit">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 cursor-help">
              <Clock className="w-5 h-5 text-indigo-500" />
              Tempo Gasto (minutos)
            </h3>
          </InfoTooltip>
          {subjectStats.length > 0 ? (
            <div className="flex-1 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectStats} layout="vertical" margin={{ left: 0, right: 30, top: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    width={100} 
                    axisLine={false} 
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 600, fill: '#64748b' }}
                  />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    formatter={(value: number) => [`${value} min`, 'Tempo']}
                  />
                  <Bar dataKey="timeSpent" radius={[0, 4, 4, 0]} barSize={20} fill="#6366f1" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400">
              <Clock className="w-8 h-8 mb-2 opacity-20" />
              <p className="text-sm">O tempo gasto aparecerá aqui.</p>
            </div>
          )}
        </Card>

        <Card className="p-6 flex flex-col min-h-[350px]">
          <InfoTooltip content="O número de respostas certas e erradas nos teus últimos 10 quizzes." className="w-fit">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 cursor-help">
              <TrendingUp className="w-5 h-5 text-emerald-500" />
              Evolução de Respostas
            </h3>
          </InfoTooltip>
          {timeSeriesData.length > 0 ? (
            <div className="flex-1 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeSeriesData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend iconType="circle" />
                  <Line type="monotone" dataKey="correct" name="Certas" stroke="#22c55e" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  <Line type="monotone" dataKey="incorrect" name="Erradas" stroke="#ef4444" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400">
              <TrendingUp className="w-8 h-8 mb-2 opacity-20" />
              <p className="text-sm">A tua evolução aparecerá aqui.</p>
            </div>
          )}
        </Card>

        <Card className="p-6 flex flex-col min-h-[350px]">
          <InfoTooltip content="Como te estás a sair em diferentes tipos de perguntas (escolha múltipla, verdadeiro/falso, etc.)." className="w-fit">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 cursor-help">
              <BarChart3 className="w-5 h-5 text-purple-500" />
              Média por Tipo de Pergunta
            </h3>
          </InfoTooltip>
          {typeStatsData.length > 0 ? (
            <div className="flex-1 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={typeStatsData} layout="vertical" margin={{ left: 0, right: 30, top: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    width={100} 
                    axisLine={false} 
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 600, fill: '#64748b' }}
                  />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    formatter={(value: number) => [`${value}%`, 'Média']}
                  />
                  <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={20} fill="#a855f7" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400">
              <BarChart3 className="w-8 h-8 mb-2 opacity-20" />
              <p className="text-sm">As estatísticas por tipo aparecerão aqui.</p>
            </div>
          )}
        </Card>

        <Card className="p-6 flex flex-col min-h-[350px]">
          <InfoTooltip content="A proporção total entre respostas corretas e incorretas em todo o teu histórico." className="w-fit">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 cursor-help">
              <PieChartIcon className="w-5 h-5 text-rose-500" />
              Distribuição de Respostas
            </h3>
          </InfoTooltip>
          {history.length > 0 ? (
            <div className="flex-1 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400">
              <PieChartIcon className="w-8 h-8 mb-2 opacity-20" />
              <p className="text-sm">A distribuição aparecerá aqui.</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

// --- Main App Logic ---

const AppContent = () => {
  const { user, profile, loading: authLoading, signIn, logout, updateProfile, setGender, addWrongAnswer } = useAuth();
  const [state, setState] = useState<AppState>('login');
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('overview');
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [correctQuestionIndices, setCorrectQuestionIndices] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<QuizAttempt[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showAvatarCustomizer, setShowAvatarCustomizer] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [startTime, setStartTime] = useState(0);
  const [showExplanation, setShowExplanation] = useState(false);
  const [userAnswers, setUserAnswers] = useState<(number | null)[]>([]);
  const [feedbacks, setFeedbacks] = useState<(string | null)[]>([]);

  const addNotification = (title: string, message: string, type: 'success' | 'info' | 'warning' = 'info', icon?: React.ReactNode, silent = false) => {
    const id = Math.random().toString(36).substring(7);
    setNotifications(prev => [...prev, { id, title, message, type, icon }]);
    if (!silent) playSound('notification');
  };

  const dismissNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      addNotification("Ligação Restabelecida", "A sincronizar o teu progresso...", "success", <Wifi className="w-5 h-5 text-emerald-500" />);
      syncOfflineData();
    };
    const handleOffline = () => {
      setIsOnline(false);
      addNotification("Modo Offline", "Estás sem internet. Podes continuar a fazer quizzes com perguntas pré-carregadas.", "warning", <WifiOff className="w-5 h-5 text-amber-500" />);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const syncOfflineData = async () => {
    if (!user || !profile) return;
    const offlineData = localStorage.getItem(`offline_attempts_${user.uid}`);
    if (!offlineData) return;

    try {
      const attempts = JSON.parse(offlineData);
      if (attempts.length === 0) return;

      for (const attempt of attempts) {
        await addDoc(collection(db, 'quizAttempts'), {
          ...attempt,
          completedAt: new Date(),
        });
      }

      localStorage.removeItem(`offline_attempts_${user.uid}`);
      addNotification("Sincronização Concluída", `${attempts.length} quizzes foram sincronizados com sucesso!`, "success");
      fetchHistory();
    } catch (error) {
      console.error("Error syncing offline data:", error);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        setState('login');
      } else if (!profile?.gender) {
        setState('gender_choice');
      } else {
        setState('dashboard');
        fetchHistory();
      }
    }
  }, [user, authLoading, profile?.gender]);

  const fetchHistory = async () => {
    if (!user) return;
    try {
      const q = query(
        collection(db, 'quizAttempts'),
        where('userId', '==', user.uid),
        orderBy('completedAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const attempts: QuizAttempt[] = [];
      querySnapshot.forEach((doc) => {
        attempts.push({ id: doc.id, ...doc.data() } as QuizAttempt);
      });
      setHistory(attempts);
    } catch (error) {
      console.error("Error fetching history:", error);
    }
  };

  const startQuiz = async (subject: Subject) => {
    const limitCheck = canTakeQuiz(subject.id);
    if (!limitCheck.allowed) {
      addNotification(
        "Limite Atingido", 
        limitCheck.reason, 
        'warning',
        <Clock className="w-5 h-5 text-amber-500" />
      );
      return;
    }

    setLoading(true);
    setSelectedSubject(subject);
    try {
      const qs = await generateQuizQuestions(subject.name, 'Geral', 10);
      setQuestions(qs);
      setCurrentQuestionIndex(0);
      setScore(0);
      setCorrectQuestionIndices([]);
      setUserAnswers(new Array(qs.length).fill(null));
      setFeedbacks(new Array(qs.length).fill(null));
      setStartTime(Date.now());
      setShowExplanation(false);
      setState('quiz');
    } catch (error) {
      console.error("Error starting quiz:", error);
      addNotification("Erro", "Não foi possível gerar o quiz. Tenta novamente.", "warning");
    } finally {
      setLoading(false);
    }
  };

  const handleOptionSelect = async (index: number) => {
    if (userAnswers[currentQuestionIndex] !== null) return;
    
    playSound('select');
    
    const newUserAnswers = [...userAnswers];
    newUserAnswers[currentQuestionIndex] = index;
    setUserAnswers(newUserAnswers);
    
    setShowExplanation(false);
    
    const correct = index === questions[currentQuestionIndex].correctOptionIndex;
    if (!correct) {
      if (selectedSubject) {
        addWrongAnswer({
          subjectId: selectedSubject.id,
          subjectName: selectedSubject.name,
          question: questions[currentQuestionIndex].text,
          userAnswer: questions[currentQuestionIndex].options[index],
          correctAnswer: questions[currentQuestionIndex].options[questions[currentQuestionIndex].correctOptionIndex],
        });
      }
    }
    
    const fb = await getFeedback(questions[currentQuestionIndex], index);
    const newFeedbacks = [...feedbacks];
    newFeedbacks[currentQuestionIndex] = fb;
    setFeedbacks(newFeedbacks);
  };

  const nextQuestion = () => {
    playSound('next');
    setShowExplanation(false);
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      finishQuiz();
    }
  };

  const prevQuestion = () => {
    if (currentQuestionIndex > 0) {
      playSound('next');
      setCurrentQuestionIndex(prev => prev - 1);
      setShowExplanation(false);
    }
  };

  const handleSaveAvatar = async (config: AvatarConfig) => {
    try {
      await updateProfile({ avatar: config });
      setShowAvatarCustomizer(false);
      addNotification(
        "Avatar Guardado!", 
        "O teu novo visual foi atualizado com sucesso.", 
        'success',
        <User className="w-5 h-5 text-emerald-500" />
      );
    } catch (error) {
      console.error("Error saving avatar:", error);
      addNotification("Erro", "Não foi possível guardar o avatar.", "warning");
    }
  };

  const canTakeQuiz = (subjectId: string) => {
    if (!profile) return { allowed: false, reason: '' };
    
    // Daily limit: 5 quizzes
    const today = new Date().toISOString().split('T')[0];
    const quizzesToday = profile.lastQuizDate === today ? (profile.quizzesDoneToday || 0) : 0;
    if (quizzesToday >= 5) {
      return { allowed: false, reason: 'Limite diário de 5 quizzes atingido. Volta amanhã!' };
    }

    // Hourly limit per subject
    const lastAt = profile.lastQuizAt?.[subjectId];
    if (lastAt) {
      const lastTime = lastAt.toDate ? lastAt.toDate() : new Date(lastAt);
      const now = Date.now();
      const diffMinutes = (now - lastTime.getTime()) / (1000 * 60);
      if (diffMinutes < 60) {
        const remaining = Math.ceil(60 - diffMinutes);
        return { allowed: false, reason: `Aguarde mais ${remaining} minutos para repetir esta disciplina.` };
      }
    }
    return { allowed: true, reason: '' };
  };

  const finishQuiz = async () => {
    const finalScore = userAnswers.reduce((acc, ans, idx) => {
      return ans === questions[idx].correctOptionIndex ? (acc as number) + 1 : acc;
    }, 0) as number;
    
    const finalCorrectIndices = userAnswers.reduce((acc, ans, idx) => {
      if (ans === questions[idx].correctOptionIndex) acc.push(idx);
      return acc;
    }, [] as number[]);

    setScore(finalScore);
    setCorrectQuestionIndices(finalCorrectIndices);
    playSound('complete');
    
    setState('results');
    if (profile && selectedSubject) {
      const durationSeconds = Math.round((Date.now() - startTime) / 1000);
      const correctCount = finalScore;
      const incorrectCount = questions.length - finalScore;
      const pointsChange = (correctCount * 10) - (incorrectCount * 10);
      const newTotalPoints = Math.max(0, (profile.totalPoints || 0) + pointsChange);
      
      const xpGain = correctCount * 25; // 25 XP per correct answer
      const newXP = (profile.xp || 0) + xpGain;
      const newLevel = getLevelFromXP(newXP);
      const leveledUp = newLevel > (profile.level || 1);

      const today = new Date().toISOString().split('T')[0];
      const isNewDay = profile.lastQuizDate !== today;
      const newQuizzesDoneToday = isNewDay ? 1 : (profile.quizzesDoneToday || 0) + 1;

      // Calculate stats by question type
      const typeStats: { [type: string]: { correct: number, total: number } } = {};
      questions.forEach((q, idx) => {
        const type = q.type || 'conceito';
        if (!typeStats[type]) typeStats[type] = { correct: 0, total: 0 };
        typeStats[type].total += 1;
        if (finalCorrectIndices.includes(idx)) {
          typeStats[type].correct += 1;
        }
      });

      const attemptData = {
        userId: user?.uid,
        subjectId: selectedSubject.id,
        subjectName: selectedSubject.name,
        score: finalScore,
        totalQuestions: questions.length,
        correctAnswers: correctCount,
        incorrectAnswers: incorrectCount,
        durationSeconds,
        typeStats,
      };

      if (!isOnline) {
        // Save locally if offline
        const existing = JSON.parse(localStorage.getItem(`offline_attempts_${user?.uid}`) || '[]');
        localStorage.setItem(`offline_attempts_${user?.uid}`, JSON.stringify([...existing, attemptData]));
        addNotification("Quiz Guardado Offline", "O teu progresso será sincronizado quando tiveres internet.", "info");
      } else {
        // Save to Firebase if online
        try {
          await addDoc(collection(db, 'quizAttempts'), {
            ...attemptData,
            completedAt: new Date(),
          });
        } catch (error) {
          console.error("Error saving quiz attempt:", error);
        }
      }

      const newCompleted = profile.completedQuizzesCount + 1;
      
      // Update streak logic (simplified)
      const lastActive = profile.lastActive?.toDate ? profile.lastActive.toDate() : (profile.lastActive ? new Date(profile.lastActive) : new Date(0));
      const diffDays = Math.floor((new Date(today).getTime() - lastActive.getTime()) / (1000 * 3600 * 24));
      
      let newStreak = profile.streak;
      let streakMessage = "";
      if (diffDays === 1) {
        newStreak += 1;
        streakMessage = `Mantiveste o teu streak! Estás há ${newStreak} dias seguidos.`;
      } else if (diffDays > 1) {
        newStreak = 1;
        streakMessage = "Começaste um novo streak hoje! Boa!";
      } else if (newStreak === 0 || profile.streak === 0) {
        newStreak = 1;
        streakMessage = "Primeiro dia de streak! Continua assim.";
      }

      await updateProfile({
        totalPoints: newTotalPoints,
        xp: newXP,
        level: newLevel,
        completedQuizzesCount: newCompleted,
        quizzesDoneToday: newQuizzesDoneToday,
        lastQuizDate: today,
        streak: newStreak,
        lastActive: new Date(),
        lastQuizAt: {
          ...profile.lastQuizAt,
          [selectedSubject.id]: new Date(),
        }
      });

      fetchHistory();
      
      // Trigger Notifications
      addNotification(
        "Quiz Concluído!", 
        `Ganhaste ${pointsChange > 0 ? '+' : ''}${pointsChange} pontos e ${xpGain} XP em ${selectedSubject.name}.`, 
        'success',
        <Trophy className="w-5 h-5 text-emerald-500" />,
        true // Silent because we play 'complete' sound
      );

      if (leveledUp) {
        setTimeout(() => {
          playSound('levelUp');
          addNotification(
            "Subiste de Nível!", 
            getMotivationalMessage(newLevel), 
            'success',
            <Sparkles className="w-5 h-5 text-indigo-500" />
          );
        }, 1000);
      }
        
      if (streakMessage) {
        setTimeout(() => {
          addNotification(
            "Streak Atualizado!", 
            streakMessage, 
            'warning',
            <Zap className="w-5 h-5 text-amber-500" />
          );
        }, 1500);
      }
    }
  };

  const theme = getThemeColors(profile?.gender, profile?.level || 1);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className={cn("min-h-screen transition-colors duration-500", `bg-${theme.bg}`)} style={{ color: `var(--tw-text-opacity, 1) rgb(var(--color-${theme.text}))` }}>
      {/* Header */}
      {user && state !== 'login' && state !== 'gender_choice' && (
        <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-slate-200">
          <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => setState('dashboard')}>
              <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", `bg-${theme.primary}`)}>
                <Brain className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-xl tracking-tight">EduQuiz</span>
            </div>
            
            <div className="flex items-center gap-4">
              <div className={cn("hidden sm:flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium border", `bg-${theme.accent} text-${theme.primary} border-${theme.primary}/10`)}>
                <Sparkles className="w-4 h-4" />
                <span>Nível {profile?.level || 1}</span>
              </div>
              <div className="hidden sm:flex items-center gap-1 bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-sm font-medium border border-amber-100">
                <Zap className="w-4 h-4 fill-amber-500 text-amber-500" />
                <span>{profile?.streak || 0} {profile?.streak === 1 ? 'dia' : 'dias'}</span>
              </div>
              <div className="hidden sm:flex items-center gap-1 bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-sm font-medium border border-indigo-100">
                <Trophy className="w-4 h-4 text-indigo-500" />
                <span>{profile?.totalPoints || 0} pts</span>
              </div>
              {!isOnline && (
                <div className="flex items-center gap-1 bg-rose-50 text-rose-700 px-3 py-1 rounded-full text-sm font-medium border border-rose-100 animate-pulse">
                  <WifiOff className="w-4 h-4" />
                  <span>Offline</span>
                </div>
              )}
              <div 
                className="w-10 h-10 rounded-full border-2 border-indigo-100 bg-white flex items-center justify-center overflow-hidden cursor-pointer hover:border-indigo-300 transition-colors"
                onClick={() => setShowAvatarCustomizer(true)}
              >
                {profile?.avatar ? (
                  <Avatar config={profile.avatar} size={32} />
                ) : (
                  <img src={profile?.photoURL} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                )}
              </div>
              <button 
                onClick={logout}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>
      )}

      <main className="max-w-4xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {state === 'login' && (
            <motion.div 
              key="login"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.1, y: -20 }}
              className="flex flex-col items-center justify-center min-h-[70vh] text-center"
            >
              <div className="w-20 h-20 bg-indigo-600 rounded-3xl flex items-center justify-center mb-8 shadow-xl shadow-indigo-200">
                <Brain className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-4xl font-extrabold mb-4 tracking-tight">Aprende a Brincar</h1>
              <p className="text-slate-500 text-lg mb-10 max-w-md">
                Quizzes divertidos para alunos do 6.º ano. Melhora as tuas notas com a ajuda da nossa IA pedagógica.
              </p>
              <Button onClick={signIn} className="w-full max-w-xs py-4 text-lg">
                Entrar com o Google
              </Button>
            </motion.div>
          )}

          {state === 'gender_choice' && (
            <motion.div
              key="gender_choice"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
            >
              <GenderChoice onSelect={setGender} />
            </motion.div>
          )}

          {state === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              className="space-y-8 pb-24 sm:pb-8"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <h2 className="text-3xl font-bold tracking-tight">Olá, {profile?.displayName?.split(' ')[0]}! 👋</h2>
                  <p className="text-slate-500">O que queres aprender hoje?</p>
                </div>
                <button 
                  onClick={() => setShowAvatarCustomizer(true)}
                  className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center group-hover:bg-indigo-100 transition-colors">
                    {profile?.avatar ? (
                      <Avatar config={profile.avatar} size={40} />
                    ) : (
                      <User className="w-6 h-6 text-indigo-600" />
                    )}
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">O teu visual</p>
                    <p className="text-sm font-bold text-slate-700">Personalizar Avatar</p>
                  </div>
                </button>
              </div>

              {/* Navigation Tabs (Desktop) */}
              <div className="hidden sm:flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-fit">
                {[
                  { id: 'overview', label: 'Visão Geral', icon: <Sparkles className="w-4 h-4" /> },
                  { id: 'subjects', label: 'Disciplinas', icon: <BookOpen className="w-4 h-4" /> },
                  { id: 'history', label: 'Histórico', icon: <RotateCcw className="w-4 h-4" /> },
                  { id: 'wrongAnswers', label: 'Erros', icon: <XCircle className="w-4 h-4" /> },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setDashboardTab(tab.id as DashboardTab)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all",
                      dashboardTab === tab.id 
                        ? "bg-white text-indigo-600 shadow-sm" 
                        : "text-slate-500 hover:text-slate-700"
                    )}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                {dashboardTab === 'overview' && (
                  <motion.div
                    key="overview"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-8"
                  >
                    {!isOnline && (
                      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-4 text-amber-800">
                        <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
                          <WifiOff className="w-5 h-5 text-amber-600" />
                        </div>
                        <div>
                          <p className="font-bold text-sm">Modo Offline Ativo</p>
                          <p className="text-xs opacity-80">Estás sem internet. Podes fazer quizzes com perguntas pré-carregadas e o teu progresso será sincronizado mais tarde.</p>
                        </div>
                      </div>
                    )}
                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <InfoTooltip content="Dias seguidos que completaste pelo menos um quiz." className="h-full">
                        <Card 
                          onClick={() => setDashboardTab('overview')}
                          className="flex flex-col items-center justify-center text-center p-4 cursor-pointer hover:border-indigo-200 transition-colors h-full"
                        >
                          <Zap className="w-6 h-6 text-amber-500 mb-2" />
                          <span className="text-2xl font-bold">{profile?.streak || 0}</span>
                          <span className="text-xs text-slate-400 uppercase font-semibold tracking-wider">Streak</span>
                        </Card>
                      </InfoTooltip>
                      <InfoTooltip content="Total de pontos ganhos ao responder corretamente a perguntas." className="h-full">
                        <Card className="flex flex-col items-center justify-center text-center p-4 h-full">
                          <Trophy className="w-6 h-6 text-indigo-500 mb-2" />
                          <span className="text-2xl font-bold">{profile?.totalPoints || 0}</span>
                          <span className="text-xs text-slate-400 uppercase font-semibold tracking-wider">Pontos</span>
                        </Card>
                      </InfoTooltip>
                      <InfoTooltip content="Número total de quizzes que completaste com sucesso." className="h-full">
                        <Card 
                          onClick={() => setDashboardTab('history')}
                          className="flex flex-col items-center justify-center text-center p-4 cursor-pointer hover:border-indigo-200 transition-colors h-full"
                        >
                          <CheckCircle2 className="w-6 h-6 text-emerald-500 mb-2" />
                          <span className="text-2xl font-bold">{profile?.completedQuizzesCount || 0}</span>
                          <span className="text-xs text-slate-400 uppercase font-semibold tracking-wider">Quizzes</span>
                        </Card>
                      </InfoTooltip>
                      <InfoTooltip content="Quizzes que ainda podes fazer hoje para ganhar XP e pontos." className="h-full">
                        <Card className="flex flex-col items-center justify-center text-center p-4 h-full">
                          <Clock className="w-6 h-6 text-rose-500 mb-2" />
                          <span className="text-2xl font-bold">
                            {5 - (profile?.lastQuizDate === new Date().toISOString().split('T')[0] ? (profile?.quizzesDoneToday || 0) : 0)}
                          </span>
                          <span className="text-xs text-slate-400 uppercase font-semibold tracking-wider">Restantes</span>
                        </Card>
                      </InfoTooltip>
                    </div>

                    {/* XP Progress Bar */}
                    <InfoTooltip content="O teu progresso geral. Ganha XP completando quizzes para subir de nível.">
                      <Card className="p-6">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
                              <Sparkles className="w-5 h-5 text-indigo-600" />
                            </div>
                            <div>
                              <h3 className="font-bold text-slate-900">Nível {profile?.level || 1}</h3>
                              <p className="text-xs text-slate-500">
                                {profile?.xp || 0} / {XP_MILESTONES[profile?.level || 1] || 'MAX'} XP
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Próximo Nível</p>
                            <p className="text-sm font-bold text-indigo-600">
                              {XP_MILESTONES[profile?.level || 1] ? `${XP_MILESTONES[profile?.level || 1] - (profile?.xp || 0)} XP para subir` : 'Nível Máximo!'}
                            </p>
                          </div>
                        </div>
                        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ 
                              width: `${Math.min(100, ((profile?.xp || 0) - (XP_MILESTONES[(profile?.level || 1) - 1] || 0)) / ((XP_MILESTONES[profile?.level || 1] || (profile?.xp || 1)) - (XP_MILESTONES[(profile?.level || 1) - 1] || 0)) * 100)}%` 
                            }}
                            className="h-full bg-indigo-600 rounded-full"
                          />
                        </div>
                      </Card>
                    </InfoTooltip>

                    {/* Progress Summary Section */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xl font-bold tracking-tight">O Teu Progresso</h3>
                        <button 
                          onClick={() => setDashboardTab('history')}
                          className="text-xs font-bold text-indigo-600 uppercase tracking-widest hover:underline"
                        >
                          Ver Detalhes
                        </button>
                      </div>
                      <ProgressSummary history={history} streak={profile?.streak || 0} />
                    </div>
                  </motion.div>
                )}

                {dashboardTab === 'subjects' && (
                  <motion.div
                    key="subjects"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-6"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold tracking-tight">Disciplinas</h3>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Escolhe uma para começar</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {SUBJECTS.map((subject) => (
                        <motion.div
                          key={subject.id}
                          whileHover={{ scale: 1.02, y: -4 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => startQuiz(subject)}
                          className="group cursor-pointer"
                        >
                          <Card className="h-full flex items-center gap-4 transition-all group-hover:border-indigo-200 group-hover:shadow-xl group-hover:ring-1 group-hover:ring-indigo-100">
                            <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm group-hover:shadow-md transition-shadow', subject.color)}>
                              {subject.icon}
                            </div>
                            <div className="flex-1">
                              <h3 className="font-bold text-lg">{subject.name}</h3>
                              <p className="text-sm text-slate-400">Praticar agora</p>
                            </div>
                            <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-500 transition-colors" />
                          </Card>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {dashboardTab === 'history' && (
                  <motion.div
                    key="history"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-6"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold tracking-tight">Histórico de Quizzes</h3>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Teus últimos resultados</span>
                    </div>
                    
                    {history.length > 0 ? (
                      <div className="grid grid-cols-1 gap-3">
                        {history.map((attempt) => (
                          <HistoryItem key={attempt.id} attempt={attempt} />
                        ))}
                      </div>
                    ) : (
                      <Card className="flex flex-col items-center justify-center py-12 text-center border-dashed border-2">
                        <RotateCcw className="w-10 h-10 text-slate-200 mb-4" />
                        <p className="text-slate-400 font-medium">Ainda não completaste nenhum quiz.</p>
                        <Button 
                          variant="outline" 
                          onClick={() => setDashboardTab('subjects')}
                          className="mt-4"
                        >
                          Começar Agora
                        </Button>
                      </Card>
                    )}
                  </motion.div>
                )}

                {dashboardTab === 'wrongAnswers' && (
                  <motion.div
                    key="wrongAnswers"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-6"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold tracking-tight">Perguntas Erradas</h3>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Revisa os teus erros para aprenderes mais</span>
                    </div>
                    
                    {profile?.wrongAnswers && profile.wrongAnswers.length > 0 ? (
                      <div className="grid grid-cols-1 gap-4">
                        {profile.wrongAnswers.map((item, idx) => (
                          <Card key={idx} className="p-6 border-l-4 border-l-rose-500">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-xs font-black text-rose-500 uppercase tracking-widest bg-rose-50 px-2 py-1 rounded">
                                {item.subjectName}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {item.timestamp?.toDate ? item.timestamp.toDate().toLocaleDateString() : 'Recentemente'}
                              </span>
                            </div>
                            <p className="font-bold text-slate-800 mb-4">{item.question}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="p-3 bg-rose-50 rounded-xl border border-rose-100">
                                <p className="text-[10px] font-bold text-rose-400 uppercase tracking-widest mb-1">A tua resposta</p>
                                <p className="text-sm font-medium text-rose-700">{item.userAnswer}</p>
                              </div>
                              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                                <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">Resposta correta</p>
                                <p className="text-sm font-medium text-emerald-700">{item.correctAnswer}</p>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <Card className="flex flex-col items-center justify-center py-12 text-center border-dashed border-2">
                        <CheckCircle2 className="w-10 h-10 text-emerald-200 mb-4" />
                        <p className="text-slate-400 font-medium">Ainda não tens erros registados. Bom trabalho!</p>
                      </Card>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
              
              {loading && (
                <div className="fixed inset-0 bg-white/60 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
                  <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="font-bold text-indigo-900 animate-pulse">A preparar o teu quiz...</p>
                </div>
              )}
            </motion.div>
          )}

          {state === 'quiz' && questions.length > 0 && (() => {
            const isAnswered = userAnswers[currentQuestionIndex] !== null;
            const selectedOption = userAnswers[currentQuestionIndex];
            const feedback = feedbacks[currentQuestionIndex];
            
            return (
              <motion.div 
                key="quiz"
                initial={{ opacity: 0, scale: 0.95, x: 20 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 1.05, x: -20 }}
                className="max-w-2xl mx-auto space-y-6"
              >
              {!isOnline && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-4 text-amber-800 mb-6">
                  <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <WifiOff className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="font-bold text-sm">Modo Offline Ativo</p>
                    <p className="text-xs opacity-80">Estás sem internet. O teu progresso será sincronizado assim que recuperares a ligação.</p>
                  </div>
                </div>
              )}
              <div className="flex justify-between items-center">
                <button 
                  onClick={() => {
                    playSound('exit');
                    if (window.confirm("Tens a certeza que queres sair? O teu progresso neste quiz será perdido.")) {
                      setState('dashboard');
                    }
                  }}
                  className="flex items-center gap-2 text-slate-400 hover:text-slate-600 font-bold text-sm transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Sair do Quiz
                </button>
                <div className="flex gap-1.5">
                  {questions.map((_, idx) => {
                    const isCorrect = userAnswers[idx] === questions[idx].correctOptionIndex;
                    const hasAnswered = userAnswers[idx] !== null;
                    
                    return (
                      <motion.div 
                        key={idx}
                        initial={false}
                        animate={{ 
                          scale: idx === currentQuestionIndex ? 1.2 : 1,
                          backgroundColor: hasAnswered 
                            ? (isCorrect ? '#10b981' : '#ef4444')
                            : (idx === currentQuestionIndex ? '#4f46e5' : '#e2e8f0')
                        }}
                        className="w-2.5 h-2.5 rounded-full"
                      />
                    );
                  })}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-indigo-600"
                  initial={{ width: 0 }}
                  animate={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
                />
              </div>

              <div className="flex justify-between items-center text-sm font-bold text-slate-400 uppercase tracking-widest">
                <span>{selectedSubject?.name}</span>
                <span>Pergunta {currentQuestionIndex + 1} de {questions.length}</span>
              </div>

              <Card className="p-8">
                <div className="text-2xl font-bold mb-8 leading-tight">
                  <ReactMarkdown 
                    remarkPlugins={[remarkMath]} 
                    rehypePlugins={[rehypeKatex]}
                  >
                    {questions[currentQuestionIndex].text}
                  </ReactMarkdown>
                </div>

                <div className="space-y-3">
                  {questions[currentQuestionIndex].options.map((option, idx) => {
                    const isSelected = selectedOption === idx;
                    const isCorrect = idx === questions[currentQuestionIndex].correctOptionIndex;
                    
                    let optionStyle = "border-slate-200 hover:border-indigo-200 hover:bg-indigo-50";
                    if (isAnswered) {
                      if (isCorrect) optionStyle = "border-emerald-500 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500";
                      else if (isSelected) optionStyle = "border-rose-500 bg-rose-50 text-rose-900 ring-1 ring-rose-500";
                      else optionStyle = "opacity-50 border-slate-100";
                    }

                    return (
                      <motion.button
                        key={idx}
                        onClick={() => handleOptionSelect(idx)}
                        whileTap={{ scale: 0.98 }}
                        whileHover={!isAnswered ? { scale: 1.02, x: 4 } : {}}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className={cn(
                          "w-full p-4 rounded-xl border-2 text-left font-medium transition-all flex items-center justify-between group relative overflow-hidden",
                          optionStyle
                        )}
                      >
                        {isSelected && !isAnswered && (
                          <motion.div 
                            layoutId="selection-bg"
                            className="absolute inset-0 bg-indigo-50/50"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                          />
                        )}
                        <div className="flex-1 relative z-10">
                          <ReactMarkdown 
                            remarkPlugins={[remarkMath]} 
                            rehypePlugins={[rehypeKatex]}
                          >
                            {option}
                          </ReactMarkdown>
                        </div>
                        {isAnswered && isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-500 ml-2" />}
                        {isAnswered && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-rose-500" />}
                      </motion.button>
                    );
                  })}
                </div>
              </Card>

              <AnimatePresence>
                {isAnswered && feedback && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    {(selectedOption === questions[currentQuestionIndex].correctOptionIndex || showExplanation) && (
                      <Card className={cn(
                        "border-l-4 p-6",
                        selectedOption === questions[currentQuestionIndex].correctOptionIndex 
                          ? "border-l-emerald-500 bg-emerald-50/30" 
                          : "border-l-amber-500 bg-amber-50/30"
                      )}>
                        <div className="flex items-start gap-3">
                          <div className={cn(
                            "p-2 rounded-lg shrink-0",
                            selectedOption === questions[currentQuestionIndex].correctOptionIndex 
                              ? "bg-emerald-100 text-emerald-600" 
                              : "bg-amber-100 text-amber-600"
                          )}>
                            <Sparkles className="w-5 h-5" />
                          </div>
                          <div className="prose prose-slate max-w-none">
                            <div className="text-slate-700 leading-relaxed">
                              <TypewriterMarkdown content={feedback} />
                            </div>
                          </div>
                        </div>
                        
                        <div className="mt-4 pt-4 border-t border-slate-200/50">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Dica de Memorização</p>
                          <div className="text-sm text-slate-600 italic">
                            <TypewriterMarkdown content={questions[currentQuestionIndex].memoryTip} />
                          </div>
                        </div>
                      </Card>
                    )}

                    {(!showExplanation && selectedOption !== questions[currentQuestionIndex].correctOptionIndex && isAnswered) ? (
                      <Button onClick={() => setShowExplanation(true)} className="w-full py-4 text-lg bg-amber-500 hover:bg-amber-600">
                        Ver Explicação Detalhada
                        <Sparkles className="w-5 h-5" />
                      </Button>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {showExplanation && selectedOption !== questions[currentQuestionIndex].correctOptionIndex && (
                          <Button 
                            onClick={() => setShowExplanation(false)} 
                            variant="outline" 
                            className="w-full py-3 border-amber-200 text-amber-700 hover:bg-amber-50"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            Voltar às Perguntas
                          </Button>
                        )}
                        <div className="flex gap-3">
                          {currentQuestionIndex > 0 && (
                            <Button onClick={prevQuestion} variant="outline" className="flex-1 py-4 text-lg">
                              <ArrowLeft className="w-5 h-5" />
                              Anterior
                            </Button>
                          )}
                          <Button onClick={nextQuestion} className="flex-[2] py-4 text-lg">
                            {currentQuestionIndex === questions.length - 1 ? 'Ver Resultados' : 'Próxima Pergunta'}
                            <ArrowRight className="w-5 h-5" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {!isAnswered && currentQuestionIndex > 0 && (
                <Button onClick={prevQuestion} variant="ghost" className="w-full text-slate-400 hover:text-slate-600">
                  <ArrowLeft className="w-4 h-4" />
                  Voltar à pergunta anterior
                </Button>
              )}
            </motion.div>
          );
          })()}

          {state === 'results' && (
            <motion.div 
              key="results"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="max-w-md mx-auto text-center space-y-8"
            >
              <div className="relative inline-block">
                <div className="w-32 h-32 bg-indigo-600 rounded-full flex items-center justify-center mx-auto shadow-2xl shadow-indigo-200">
                  <Trophy className="w-16 h-16 text-white" />
                </div>
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3, type: 'spring' }}
                  className="absolute -top-2 -right-2 bg-amber-400 text-white p-2 rounded-full shadow-lg"
                >
                  <Sparkles className="w-6 h-6" />
                </motion.div>
              </div>

              <div className="space-y-2">
                <h2 className="text-4xl font-black tracking-tight">Excelente Trabalho!</h2>
                <p className="text-slate-500">Concluíste o quiz de {selectedSubject?.name}.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Card className="p-6">
                  <span className="block text-3xl font-bold text-indigo-600">{score}/{questions.length}</span>
                  <span className="text-xs text-slate-400 uppercase font-bold tracking-widest">Respostas</span>
                </Card>
                <Card className="p-6">
                  <span className="block text-3xl font-bold text-emerald-500">+{score * 10}</span>
                  <span className="text-xs text-slate-400 uppercase font-bold tracking-widest">Pontos</span>
                </Card>
              </div>

              <div className="space-y-3">
                <Button onClick={() => setState('dashboard')} className="w-full py-4">
                  <Home className="w-5 h-5" />
                  Voltar ao Início
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => selectedSubject && startQuiz(selectedSubject)} 
                  className="w-full py-4"
                >
                  <RotateCcw className="w-5 h-5" />
                  Tentar Novamente
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Avatar Customizer Modal */}
      <AnimatePresence>
        {showAvatarCustomizer && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAvatarCustomizer(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <AvatarCustomizer 
              initialConfig={profile?.avatar}
              onSave={handleSaveAvatar}
              onClose={() => setShowAvatarCustomizer(false)}
            />
          </div>
        )}
      </AnimatePresence>

      {/* Notifications Overlay */}
      <div className="fixed bottom-20 sm:bottom-6 right-6 z-50 flex flex-col gap-3 pointer-events-none">
        <AnimatePresence>
          {notifications.map(n => (
            <NotificationToast key={n.id} notification={n} onDismiss={dismissNotification} />
          ))}
        </AnimatePresence>
      </div>

      {/* Bottom Navigation (Mobile) */}
      {user && state === 'dashboard' && (
        <div className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 flex items-center justify-between z-40">
          {[
            { id: 'overview', label: 'Início', icon: <Home className="w-6 h-6" /> },
            { id: 'subjects', label: 'Aprender', icon: <BookOpen className="w-6 h-6" /> },
            { id: 'history', label: 'Histórico', icon: <RotateCcw className="w-6 h-6" /> },
            { id: 'wrongAnswers', label: 'Erros', icon: <XCircle className="w-6 h-6" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setDashboardTab(tab.id as DashboardTab)}
              className={cn(
                "flex flex-col items-center gap-1 transition-colors",
                dashboardTab === tab.id ? "text-indigo-600" : "text-slate-400"
              )}
            >
              {tab.id === 'wrongAnswers' ? <XCircle className="w-6 h-6" /> : tab.icon}
              <span className="text-[10px] font-bold uppercase tracking-wider">{tab.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
