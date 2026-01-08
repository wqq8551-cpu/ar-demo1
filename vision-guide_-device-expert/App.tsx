
import React, { useState, useRef, useMemo } from 'react';
import CameraView, { CameraHandle } from './components/CameraView';
import { identifyDevices, getTutorial } from './services/geminiService';
import { AppState, DeviceInfo, DeviceTutorial, InteractionType } from './types';

const InteractionIcon: React.FC<{ type: InteractionType }> = ({ type }) => {
  switch (type) {
    case 'tap':
      return (
        <div className="relative">
          <i className="fas fa-hand-pointer text-3xl text-blue-500 animate-[click_1.5s_infinite]"></i>
          <div className="absolute top-0 left-0 w-8 h-8 rounded-full border-2 border-blue-500/50 animate-ping"></div>
        </div>
      );
    case 'swipe_up':
      return <i className="fas fa-arrow-up text-3xl text-blue-500 animate-bounce"></i>;
    case 'swipe_down':
      return <i className="fas fa-arrow-down text-3xl text-blue-500 animate-bounce"></i>;
    case 'swipe_left':
      return <i className="fas fa-arrow-left text-3xl text-blue-500 animate-[bounceX_1s_infinite]"></i>;
    case 'swipe_right':
      return <i className="fas fa-arrow-right text-3xl text-blue-500 animate-[bounceX_1s_infinite]"></i>;
    case 'press':
      return <i className="fas fa-hand-back-fist text-3xl text-blue-500 animate-pulse"></i>;
    case 'rotate':
      return <i className="fas fa-arrows-rotate text-3xl text-blue-500 animate-spin"></i>;
    default:
      return <div className="w-8 h-8 rounded-full bg-blue-500 animate-pulse shadow-[0_0_15px_rgba(59,130,246,0.8)]"></div>;
  }
};

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<DeviceInfo | null>(null);
  const [tutorial, setTutorial] = useState<DeviceTutorial | null>(null);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [lastCapture, setLastCapture] = useState<string | null>(null);
  
  const cameraRef = useRef<CameraHandle>(null);

  const handleToggleCamera = () => {
    if (state === AppState.IDLE) {
      setState(AppState.CAMERA_OPEN);
    } else {
      setState(AppState.IDLE);
      setDevices([]);
      setSelectedDevice(null);
      setTutorial(null);
      setCurrentStepIdx(0);
      setLastCapture(null);
    }
  };

  const handleStartIdentification = async () => {
    if (!cameraRef.current) return;
    setLoading(true);
    setState(AppState.IDENTIFYING);
    
    const base64 = cameraRef.current.capture();
    if (base64) {
      setLastCapture(base64);
      const identifiedDevices = await identifyDevices(base64);
      setDevices(identifiedDevices);
      setState(AppState.SELECTING);
    } else {
      alert("无法截取图像，请重试。");
      setState(AppState.CAMERA_OPEN);
    }
    setLoading(false);
  };

  const handleSelectDevice = async (device: DeviceInfo) => {
    if (!lastCapture) return;
    setLoading(true);
    setSelectedDevice(device);
    const guide = await getTutorial(device.name, lastCapture);
    if (guide) {
      setTutorial(guide);
      setCurrentStepIdx(0);
      setState(AppState.LEARNING);
    } else {
      alert("无法生成教程，请重试。");
    }
    setLoading(false);
  };

  const nextStep = () => {
    if (!tutorial) return;
    if (currentStepIdx < tutorial.steps.length - 1) {
      setCurrentStepIdx(prev => prev + 1);
    } else {
      handleReset();
    }
  };

  const handleReset = () => {
    setState(AppState.CAMERA_OPEN);
    setDevices([]);
    setSelectedDevice(null);
    setTutorial(null);
    setCurrentStepIdx(0);
    setLastCapture(null);
  };

  const currentStep = useMemo(() => tutorial?.steps[currentStepIdx], [tutorial, currentStepIdx]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col overflow-hidden">
      <style>{`
        @keyframes click {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(0.85); opacity: 0.8; }
        }
        @keyframes bounceX {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(5px); }
        }
      `}</style>

      {/* Header */}
      <header className="bg-slate-900/50 border-b border-slate-800 px-6 py-4 backdrop-blur-md z-50">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/40">
              <i className="fas fa-wand-magic-sparkles text-xl text-white"></i>
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight tracking-tight">VisionGuide AR</h1>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Dynamic Visual Instructions</p>
            </div>
          </div>
          
          {state !== AppState.IDLE && (
            <button 
              onClick={handleToggleCamera}
              className="w-10 h-10 rounded-full flex items-center justify-center bg-slate-800 hover:bg-red-500/20 hover:text-red-400 transition-all"
            >
              <i className="fas fa-power-off"></i>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 relative flex flex-col">
        <div className="relative flex-1 w-full max-w-6xl mx-auto md:p-6">
          <div className="relative w-full h-full md:rounded-3xl overflow-hidden shadow-2xl ring-1 ring-slate-800 bg-black">
            <CameraView 
              ref={cameraRef} 
              isActive={state !== AppState.IDLE} 
            />

            {/* AR Overlays (Learning Mode) */}
            {state === AppState.LEARNING && currentStep && (
              <div className="absolute inset-0 z-20 pointer-events-none">
                {/* Dynamic Step Marker */}
                <div 
                  className="absolute transition-all duration-700 ease-in-out"
                  style={{ 
                    left: `${currentStep.position.x}%`, 
                    top: `${currentStep.position.y}%`,
                    transform: 'translate(-50%, -50%)' 
                  }}
                >
                  {/* Interaction Icon */}
                  <div className="flex flex-col items-center">
                    <InteractionIcon type={currentStep.interactionType} />
                    
                    {/* Sticky Card Overlay */}
                    <div 
                      onClick={(e) => { e.stopPropagation(); nextStep(); }}
                      className="mt-6 w-[280px] pointer-events-auto cursor-pointer animate-in fade-in zoom-in slide-in-from-top-4 duration-300"
                    >
                      <div className="relative bg-white/95 backdrop-blur-xl text-slate-900 rounded-2xl p-5 shadow-2xl border border-white/50 group hover:scale-[1.02] transition-transform">
                        {/* Connecting Line to point */}
                        <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-0.5 h-4 bg-blue-500/50"></div>
                        
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-black uppercase text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                            步骤 {currentStepIdx + 1} / {tutorial?.steps.length}
                          </span>
                          <div className="flex gap-0.5">
                            {tutorial?.steps.map((_, i) => (
                              <div key={i} className={`w-3 h-1 rounded-full ${i <= currentStepIdx ? 'bg-blue-500' : 'bg-slate-200'}`}></div>
                            ))}
                          </div>
                        </div>

                        <h3 className="font-bold text-lg mb-1 leading-tight">{currentStep.title}</h3>
                        <p className="text-sm text-slate-600 mb-4 leading-snug">{currentStep.instruction}</p>
                        
                        {currentStep.tip && (
                          <div className="text-[11px] bg-amber-50 text-amber-700 p-2 rounded-lg mb-4 flex gap-2 items-start">
                            <i className="fas fa-lightbulb mt-0.5"></i>
                            <span>{currentStep.tip}</span>
                          </div>
                        )}

                        <button 
                          onClick={(e) => { e.stopPropagation(); nextStep(); }}
                          className="w-full py-2.5 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 group"
                        >
                          {currentStepIdx < (tutorial?.steps.length || 0) - 1 ? (
                            <>
                              下一步指引
                              <i className="fas fa-arrow-right group-hover:translate-x-1 transition-transform"></i>
                            </>
                          ) : (
                            <>
                              完成学习
                              <i className="fas fa-check"></i>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Selecting Mode Point Overlays */}
            {state === AppState.SELECTING && devices.length > 0 && (
              <div className="absolute inset-0 z-20 pointer-events-none">
                {devices.map((device) => (
                  <button
                    key={device.id}
                    onClick={() => handleSelectDevice(device)}
                    className="absolute pointer-events-auto animate-in zoom-in duration-300 transition-transform hover:scale-110"
                    style={{ 
                      left: `${device.position.x}%`, 
                      top: `${device.position.y}%`,
                      transform: 'translate(-50%, -50%)'
                    }}
                  >
                    <div className="relative flex items-center group">
                      <div className="w-8 h-8 rounded-full border-4 border-white bg-blue-500 flex items-center justify-center text-white shadow-xl animate-pulse">
                        <i className="fas fa-magnifying-glass text-[10px]"></i>
                      </div>
                      <div className="ml-3 px-3 py-1.5 bg-black/80 backdrop-blur-md text-white rounded-lg text-xs font-bold whitespace-nowrap border border-white/20">
                        {device.name}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
            
            {/* Action Center */}
            <div className="absolute bottom-0 left-0 right-0 p-8 flex flex-col items-center pointer-events-none">
              <div className="pointer-events-auto">
                {state === AppState.IDLE && (
                  <button
                    onClick={handleToggleCamera}
                    className="px-8 py-4 bg-blue-600 text-white rounded-full font-bold text-lg shadow-2xl shadow-blue-500/40 hover:bg-blue-500 transition-all hover:scale-105 flex items-center gap-3"
                  >
                    <i className="fas fa-camera"></i>
                    开启视觉助手
                  </button>
                )}

                {state === AppState.CAMERA_OPEN && (
                  <button
                    onClick={handleStartIdentification}
                    disabled={loading}
                    className="px-10 py-5 bg-white text-slate-900 rounded-full font-black text-xl shadow-2xl hover:bg-blue-50 transition-all flex items-center gap-4 group"
                  >
                    {loading ? (
                      <i className="fas fa-circle-notch fa-spin text-blue-600"></i>
                    ) : (
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                        <i className="fas fa-search text-sm"></i>
                      </div>
                    )}
                    扫描环境中的设备
                  </button>
                )}
              </div>
            </div>

            {loading && (
              <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-md z-40 flex items-center justify-center">
                <div className="text-center">
                  <div className="relative w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                    <div className="absolute inset-0 border-4 border-blue-500/20 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-t-blue-500 rounded-full animate-spin"></div>
                    <i className="fas fa-brain text-2xl text-blue-400 animate-pulse"></i>
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">Gemini AI 正在分析</h3>
                  <p className="font-medium text-slate-400 text-sm tracking-wide">正在计算设备坐标与操作指引...</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Desktop List View for Selection */}
        {state === AppState.SELECTING && (
          <div className="max-w-6xl mx-auto w-full px-6 pb-12 mt-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-slate-900/50 rounded-2xl p-6 border border-slate-800 backdrop-blur-sm">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <i className="fas fa-hand-pointer text-blue-500"></i>
                识别到以下设备，请点击进入学习：
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {devices.map((device) => (
                  <button
                    key={device.id}
                    onClick={() => handleSelectDevice(device)}
                    className="p-4 bg-slate-800/40 rounded-xl border border-slate-700 hover:border-blue-500 transition-all text-left flex gap-4 group"
                  >
                    <div className="w-12 h-12 rounded-lg bg-slate-700/50 flex items-center justify-center text-slate-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                      <i className="fas fa-box-open text-xl"></i>
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-100">{device.name}</h3>
                      <p className="text-xs text-slate-400">{device.category}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* AR Context Note */}
      <footer className="py-4 text-center text-[10px] text-slate-600 font-bold uppercase tracking-[0.2em] border-t border-slate-900">
        AR Experience powered by Gemini Vision & Coordination
      </footer>
    </div>
  );
};

export default App;
