import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, Check, RotateCcw, Palette, User, Shirt, Eye } from 'lucide-react';
import { Avatar, AvatarConfig, DEFAULT_AVATAR } from './Avatar';
import { cn } from '../lib/utils';

interface AvatarCustomizerProps {
  initialConfig?: AvatarConfig;
  onSave: (config: AvatarConfig) => void;
  onClose: () => void;
}

const HAIR_OPTIONS = ['short', 'long', 'curly', 'spike', 'bald'];
const EYE_OPTIONS = ['normal', 'wink', 'happy', 'glasses'];
const CLOTHING_OPTIONS = ['shirt', 'hoodie', 'dress', 'suit'];

const SKIN_COLORS = ['#FFDBAC', '#F1C27D', '#E0AC69', '#8D5524', '#C68642', '#AD8762'];
const HAIR_COLORS = ['#4B2C20', '#1A1A1A', '#D6B85A', '#A52A2A', '#808080', '#FFFFFF'];
const CLOTHING_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#3b82f6', '#1e293b'];
const EYE_COLORS = ['#000000', '#4B2C20', '#3b82f6', '#10b981', '#808080'];

export const AvatarCustomizer: React.FC<AvatarCustomizerProps> = ({ initialConfig, onSave, onClose }) => {
  const [config, setConfig] = useState<AvatarConfig>({ ...DEFAULT_AVATAR, ...initialConfig });
  const [activeTab, setActiveTab] = useState<'parts' | 'colors'>('parts');

  const updateConfig = (key: keyof AvatarConfig, value: string) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden max-w-2xl w-full mx-auto"
    >
      <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <User className="w-5 h-5 text-indigo-600" />
          Personaliza o teu Avatar
        </h3>
        <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
          <X className="w-5 h-5 text-slate-400" />
        </button>
      </div>

      <div className="flex flex-col md:flex-row">
        {/* Preview Area */}
        <div className="p-8 bg-slate-50 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-100 min-w-[260px]">
          <div className="bg-white p-8 rounded-full shadow-xl border-4 border-white mb-6 relative group">
            <Avatar config={config} size={160} />
            <div className="absolute inset-0 rounded-full bg-indigo-600/0 group-hover:bg-indigo-600/5 transition-colors pointer-events-none" />
          </div>
          <button 
            onClick={() => setConfig(DEFAULT_AVATAR)}
            className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1 hover:text-indigo-600 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Resetar Estilo
          </button>
        </div>

        {/* Controls Area */}
        <div className="flex-1 p-6 space-y-6">
          {/* Tabs */}
          <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
            <button 
              onClick={() => setActiveTab('parts')}
              className={cn(
                "flex-1 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2",
                activeTab === 'parts' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
              )}
            >
              <Shirt className="w-4 h-4" />
              Estilo
            </button>
            <button 
              onClick={() => setActiveTab('colors')}
              className={cn(
                "flex-1 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2",
                activeTab === 'colors' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
              )}
            >
              <Palette className="w-4 h-4" />
              Cores
            </button>
          </div>

          <div className="space-y-6 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
            {activeTab === 'parts' ? (
              <>
                <section>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block">Tipo de Cabelo</label>
                  <div className="grid grid-cols-3 gap-2">
                    {HAIR_OPTIONS.map(opt => (
                      <button 
                        key={opt}
                        onClick={() => updateConfig('hair', opt)}
                        className={cn(
                          "py-2.5 rounded-xl border-2 text-xs font-bold capitalize transition-all",
                          config.hair === opt ? "border-indigo-600 bg-indigo-50 text-indigo-600" : "border-slate-100 hover:border-slate-200 text-slate-600"
                        )}
                      >
                        {opt === 'short' ? 'Curto' : opt === 'long' ? 'Comprido' : opt === 'curly' ? 'Encaracolado' : opt === 'spike' ? 'Espetado' : 'Careca'}
                      </button>
                    ))}
                  </div>
                </section>

                <section>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block">Expressão dos Olhos</label>
                  <div className="grid grid-cols-2 gap-2">
                    {EYE_OPTIONS.map(opt => (
                      <button 
                        key={opt}
                        onClick={() => updateConfig('eyes', opt)}
                        className={cn(
                          "py-2.5 rounded-xl border-2 text-xs font-bold capitalize transition-all",
                          config.eyes === opt ? "border-indigo-600 bg-indigo-50 text-indigo-600" : "border-slate-100 hover:border-slate-200 text-slate-600"
                        )}
                      >
                        {opt === 'normal' ? 'Normal' : opt === 'wink' ? 'Piscadela' : opt === 'happy' ? 'Feliz' : 'Óculos'}
                      </button>
                    ))}
                  </div>
                </section>

                <section>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block">Vestuário</label>
                  <div className="grid grid-cols-2 gap-2">
                    {CLOTHING_OPTIONS.map(opt => (
                      <button 
                        key={opt}
                        onClick={() => updateConfig('clothing', opt)}
                        className={cn(
                          "py-2.5 rounded-xl border-2 text-xs font-bold capitalize transition-all",
                          config.clothing === opt ? "border-indigo-600 bg-indigo-50 text-indigo-600" : "border-slate-100 hover:border-slate-200 text-slate-600"
                        )}
                      >
                        {opt === 'shirt' ? 'T-Shirt' : opt === 'hoodie' ? 'Hoodie' : opt === 'dress' ? 'Vestido' : 'Fato'}
                      </button>
                    ))}
                  </div>
                </section>
              </>
            ) : (
              <>
                <section>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block">Tom de Pele</label>
                  <div className="flex flex-wrap gap-3">
                    {SKIN_COLORS.map(color => (
                      <button 
                        key={color}
                        onClick={() => updateConfig('skinColor', color)}
                        className={cn(
                          "w-10 h-10 rounded-full border-2 transition-all flex items-center justify-center shadow-sm",
                          config.skinColor === color ? "border-indigo-600 scale-110 ring-4 ring-indigo-50" : "border-white"
                        )}
                        style={{ backgroundColor: color }}
                      >
                        {config.skinColor === color && <Check className="w-5 h-5 text-white drop-shadow-md" />}
                      </button>
                    ))}
                  </div>
                </section>

                <section>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block">Cor do Cabelo</label>
                  <div className="flex flex-wrap gap-3">
                    {HAIR_COLORS.map(color => (
                      <button 
                        key={color}
                        onClick={() => updateConfig('hairColor', color)}
                        className={cn(
                          "w-10 h-10 rounded-full border-2 transition-all flex items-center justify-center shadow-sm",
                          config.hairColor === color ? "border-indigo-600 scale-110 ring-4 ring-indigo-50" : "border-white"
                        )}
                        style={{ backgroundColor: color }}
                      >
                        {config.hairColor === color && <Check className="w-5 h-5 text-white drop-shadow-md" />}
                      </button>
                    ))}
                  </div>
                </section>

                <section>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block">Cor dos Olhos</label>
                  <div className="flex flex-wrap gap-3">
                    {EYE_COLORS.map(color => (
                      <button 
                        key={color}
                        onClick={() => updateConfig('eyeColor', color)}
                        className={cn(
                          "w-10 h-10 rounded-full border-2 transition-all flex items-center justify-center shadow-sm",
                          config.eyeColor === color ? "border-indigo-600 scale-110 ring-4 ring-indigo-50" : "border-white"
                        )}
                        style={{ backgroundColor: color }}
                      >
                        {config.eyeColor === color && <Check className="w-5 h-5 text-white drop-shadow-md" />}
                      </button>
                    ))}
                  </div>
                </section>

                <section>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block">Cor da Roupa</label>
                  <div className="flex flex-wrap gap-3">
                    {CLOTHING_COLORS.map(color => (
                      <button 
                        key={color}
                        onClick={() => updateConfig('clothingColor', color)}
                        className={cn(
                          "w-10 h-10 rounded-full border-2 transition-all flex items-center justify-center shadow-sm",
                          config.clothingColor === color ? "border-indigo-600 scale-110 ring-4 ring-indigo-50" : "border-white"
                        )}
                        style={{ backgroundColor: color }}
                      >
                        {config.clothingColor === color && <Check className="w-5 h-5 text-white drop-shadow-md" />}
                      </button>
                    ))}
                  </div>
                </section>
              </>
            )}
          </div>

          <div className="pt-4 flex gap-3">
            <button 
              onClick={onClose}
              className="flex-1 py-3.5 rounded-2xl font-bold text-slate-500 hover:bg-slate-100 transition-all"
            >
              Cancelar
            </button>
            <button 
              onClick={() => onSave(config)}
              className="flex-[2] py-3.5 rounded-2xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-xl shadow-indigo-200 transition-all flex items-center justify-center gap-2"
            >
              <Check className="w-5 h-5" />
              Guardar Avatar
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
