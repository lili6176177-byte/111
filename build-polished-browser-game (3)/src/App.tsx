import { useState, useRef, useEffect } from 'react';
import { 
  Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, 
  Upload, Folder, Music, User, Search, 
  Heart, Download, List, Disc,
  ChevronRight, Menu, X
} from 'lucide-react';
import './App.css';
import { AgreementModal } from './components/AgreementModal';

// ==================== 类型定义 ====================
interface Song {
  id: string;
  title: string;
  artist: string;
  producer: string;
  album: string;
  category: string;
  subCategory: string;
  duration: number;
  cover: string;
  audioUrl: string;
  isSingle: boolean;
  uploadDate: string;
  playCount: number;
  downloadCount: number;
}

interface Album {
  id: string;
  name: string;
  cover: string;
  producer: string;
  category: string;
  subCategory: string;
  songs: Song[];
  isCarAlbum: boolean;
  createdAt: string;
}

interface Category {
  id: string;
  name: string;
  subCategories: string[];
  color: string;
}

interface UserProfile {
  id: string;
  username: string;
  email: string;
  avatar: string;
  isProducer: boolean;
  membership: 'free' | 'premium';
  balance: number;
  listenedSongs: string[];
  likedSongs: string[];
  downloadedSongs: string[];
}

// ==================== 模拟数据 ====================
const CATEGORIES: Category[] = [
  { id: '1', name: 'House', subCategories: ['Deep House', 'Future House', 'Bass House'], color: '#ff6b6b' },
  { id: '2', name: 'Techno', subCategories: ['Melodic Techno', 'Hard Techno', 'Tech House'], color: '#4ecdc4' },
  { id: '3', name: 'Trance', subCategories: ['Progressive Trance', 'Psy Trance', 'Uplifting Trance'], color: '#45b7d1' },
  { id: '4', name: 'EDM', subCategories: ['Big Room', 'Electro House', 'Dubstep'], color: '#f9ca24' },
  { id: '5', name: 'Remix', subCategories: ['华语Remix', '欧美Remix', 'K-Pop Remix'], color: '#6c5ce7' },
];

const MOCK_ALBUMS: Album[] = [
  {
    id: '1',
    name: '车载DJ精选 Vol.1',
    cover: 'https://picsum.photos/400/400?random=1',
    producer: 'DJ King',
    category: 'House',
    subCategory: 'Future House',
    isCarAlbum: true,
    createdAt: '2024-01-15',
    songs: Array.from({ length: 10 }, (_, i) => ({
      id: `s1-${i}`,
      title: `夏日派对 ${i + 1}`,
      artist: `歌手 ${i + 1}`,
      producer: 'DJ King',
      album: '车载DJ精选 Vol.1',
      category: 'House',
      subCategory: 'Future House',
      duration: 180 + Math.floor(Math.random() * 120),
      cover: 'https://picsum.photos/400/400?random=1',
      audioUrl: '',
      isSingle: false,
      uploadDate: '2024-01-15',
      playCount: Math.floor(Math.random() * 10000),
      downloadCount: Math.floor(Math.random() * 1000),
    })),
  },
  {
    id: '2',
    name: '深夜Techno',
    cover: 'https://picsum.photos/400/400?random=2',
    producer: 'Techno Master',
    category: 'Techno',
    subCategory: 'Melodic Techno',
    isCarAlbum: false,
    createdAt: '2024-01-10',
    songs: Array.from({ length: 5 }, (_, i) => ({
      id: `s2-${i}`,
      title: `深夜 ${i + 1}`,
      artist: `艺人 ${i + 1}`,
      producer: 'Techno Master',
      album: '深夜Techno',
      category: 'Techno',
      subCategory: 'Melodic Techno',
      duration: 200 + Math.floor(Math.random() * 150),
      cover: 'https://picsum.photos/400/400?random=2',
      audioUrl: '',
      isSingle: true,
      uploadDate: '2024-01-10',
      playCount: Math.floor(Math.random() * 8000),
      downloadCount: Math.floor(Math.random() * 800),
    })),
  },
];

// ==================== 音频可视化组件 ====================
const AudioVisualizer = ({ isPlaying }: { isPlaying: boolean }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const bars = 64;
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    let time = 0;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barWidth = canvas.width / bars;
      
      for (let i = 0; i < bars; i++) {
        const height = isPlaying 
          ? Math.sin(time * 0.1 + i * 0.2) * 20 + Math.random() * 30 + 10
          : Math.sin(time * 0.05 + i * 0.1) * 5 + 5;
        
        const gradient = ctx.createLinearGradient(0, canvas.height - height, 0, canvas.height);
        gradient.addColorStop(0, '#ff6b6b');
        gradient.addColorStop(0.5, '#feca57');
        gradient.addColorStop(1, '#48dbfb');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(i * barWidth, canvas.height - height, barWidth - 2, height);
      }
      
      time++;
      animationRef.current = requestAnimationFrame(animate);
    };
    
    animate();
    return () => cancelAnimationFrame(animationRef.current);
  }, [isPlaying]);
  
  return (
    <canvas 
      ref={canvasRef} 
      width={300} 
      height={60} 
      className="visualizer"
    />
  );
};

// ==================== 批量上传组件 ====================
const BatchUpload = ({ onClose }: { onClose: () => void }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [parsedFiles, setParsedFiles] = useState<any[]>([]);

  const parseFileName = (fileName: string) => {
    // 格式: 序号_制作人_歌手_歌名.mp3
    const parts = fileName.replace('.mp3', '').split('_');
    if (parts.length >= 4) {
      return {
        seq: parts[0],
        producer: parts[1],
        artist: parts[2],
        title: parts[3],
        fileName: fileName,
      };
    }
    return null;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    
    // 检查文件大小（视频文件限制500MB）
    const maxSize = 500 * 1024 * 1024; // 500MB
    const validFiles = selected.filter(f => {
      if (f.size > maxSize) {
        alert(`文件 ${f.name} 超过500MB限制，请压缩后上传`);
        return false;
      }
      return true;
    });
    
    setFiles(validFiles);
    
    const parsed = validFiles.map(f => parseFileName(f.name)).filter(Boolean);
    setParsedFiles(parsed);
  };

  const handleUpload = async () => {
    setUploading(true);
    // 模拟上传进度
    for (let i = 0; i <= 100; i += 5) {
      setProgress(i);
      await new Promise(r => setTimeout(r, 100));
    }
    setUploading(false);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content upload-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2><Upload size={24} /> 批量上传歌曲</h2>
          <button className="close-btn" onClick={onClose}><X size={20} /></button>
        </div>
        
        <div className="upload-info">
          <h3>📋 文件名格式说明</h3>
          <p>格式：<code>序号_制作人_歌手_歌名.mp3</code></p>
          <p>示例：<code>001_DJ_King_周杰伦_青花瓷.mp3</code></p>
        </div>

        <div className="upload-area">
          <input
            type="file"
            multiple
            accept=".mp3,.wav,.flac,.mp4,.mov,.avi,.mkv,.webm,video/*,audio/*"
            onChange={handleFileSelect}
            id="file-input"
            hidden
          />
          <label htmlFor="file-input" className="upload-label">
            <Upload size={48} />
            <span>点击或拖拽文件到此处</span>
            <span className="sub">支持音频(MP3/WAV/FLAC)和视频(MP4/MOV/AVI/MKV)格式</span>
          </label>
        </div>

        {parsedFiles.length > 0 && (
          <div className="file-list">
            <h4>已解析 {parsedFiles.length} 个文件</h4>
            <div className="parsed-table">
              <table>
                <thead>
                  <tr>
                    <th>类型</th>
                    <th>序号</th>
                    <th>制作人</th>
                    <th>歌手</th>
                    <th>歌名</th>
                    <th>大小</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedFiles.slice(0, 10).map((f, i) => {
                    const file = files[i];
                    const isVideo = file?.type?.startsWith('video/') || 
                                   file?.name?.match(/\.(mp4|mov|avi|mkv|webm)$/i);
                    const sizeMB = file ? (file.size / (1024 * 1024)).toFixed(1) : '0';
                    return (
                      <tr key={i}>
                        <td>{isVideo ? '🎬 视频' : '🎵 音频'}</td>
                        <td>{f.seq}</td>
                        <td>{f.producer}</td>
                        <td>{f.artist}</td>
                        <td>{f.title}</td>
                        <td>{sizeMB} MB</td>
                      </tr>
                    );
                  })}
                  {parsedFiles.length > 10 && (
                    <tr><td colSpan={6}>...还有 {parsedFiles.length - 10} 个文件</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {uploading && (
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
            <span>{progress}%</span>
          </div>
        )}

        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>取消</button>
          <button 
            className="btn-primary" 
            onClick={handleUpload}
            disabled={files.length === 0 || uploading}
          >
            {uploading ? '上传中...' : `开始上传 (${files.length}首)`}
          </button>
        </div>
      </div>
    </div>
  );
};

// ==================== 播放器组件 ====================
const Player = ({ 
  currentSong, 
  isPlaying, 
  onPlayPause, 
  onNext, 
  onPrev,
  progress,
  volume,
  onVolumeChange,
  currentTime,
  duration,
}: any) => {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="player-bar">
      <div className="player-info">
        {currentSong ? (
          <>
            <img src={currentSong.cover} alt={currentSong.title} className="player-cover" />
            <div className="player-meta">
              <h4>{currentSong.title}</h4>
              <p>{currentSong.artist} · {currentSong.producer}</p>
            </div>
          </>
        ) : (
          <div className="player-meta">
            <h4>未在播放</h4>
            <p>选择一首歌曲开始</p>
          </div>
        )}
      </div>

      <div className="player-controls">
        <div className="control-buttons">
          <button onClick={onPrev}><SkipBack size={20} /></button>
          <button className="play-btn" onClick={onPlayPause}>
            {isPlaying ? <Pause size={24} /> : <Play size={24} />}
          </button>
          <button onClick={onNext}><SkipForward size={20} /></button>
        </div>
        <div className="progress-bar-container">
          <span>{formatTime(currentTime)}</span>
          <div className="progress-bar-player">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      <div className="player-extra">
        <AudioVisualizer isPlaying={isPlaying} />
        <div className="volume-control">
          <button onClick={() => onVolumeChange(volume === 0 ? 100 : 0)}>
            {volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>
          <input 
            type="range" 
            min="0" 
            max="100" 
            value={volume} 
            onChange={(e) => onVolumeChange(Number(e.target.value))}
          />
        </div>
      </div>
    </div>
  );
};

// ==================== 主页分类展示 ====================
const CategorySection = () => {
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);

  return (
    <section className="category-section">
      <h2 className="section-title">
        <Disc size={28} />
        歌曲分类
        <span className="subtitle">探索你喜欢的音乐风格</span>
      </h2>
      <div className="category-grid">
        {CATEGORIES.map((cat, index) => (
          <div
            key={cat.id}
            className="category-card"
            style={{ 
              '--cat-color': cat.color,
              animationDelay: `${index * 0.1}s`
            } as React.CSSProperties}
            onMouseEnter={() => setHoveredCat(cat.id)}
            onMouseLeave={() => setHoveredCat(null)}
          >
            <div className="cat-bg" style={{ background: cat.color }} />
            <h3>{cat.name}</h3>
            <div className={`sub-cats ${hoveredCat === cat.id ? 'show' : ''}`}>
              {cat.subCategories.map((sub, i) => (
                <span key={i} className="sub-tag">{sub}</span>
              ))}
            </div>
            <ChevronRight className="arrow" />
          </div>
        ))}
      </div>
    </section>
  );
};

// ==================== 专辑展示 ====================
const AlbumSection = () => {
  return (
    <section className="album-section">
      <h2 className="section-title">
        <List size={28} />
        热门专辑
        <button className="view-more">查看更多 <ChevronRight size={16} /></button>
      </h2>
      <div className="album-scroll">
        {MOCK_ALBUMS.map((album, index) => (
          <div 
            key={album.id} 
            className="album-card"
            style={{ animationDelay: `${index * 0.15}s` }}
          >
            <div className="album-cover-wrapper">
              <img src={album.cover} alt={album.name} />
              <div className="album-overlay">
                <button className="play-icon"><Play size={32} fill="white" /></button>
              </div>
              {album.isCarAlbum && <span className="car-badge">🚗 车载</span>}
            </div>
            <h4>{album.name}</h4>
            <p>{album.producer}</p>
            <span className="song-count">{album.songs.length} 首</span>
          </div>
        ))}
      </div>
    </section>
  );
};

// ==================== 主应用 ====================
function App() {
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(80);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showUpload, setShowUpload] = useState(false);
  const [showAgreement, setShowAgreement] = useState(false);
  const [agreementType, setAgreementType] = useState<'upload' | 'producer' | 'custom'>('upload');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('home');
  const [user] = useState<UserProfile | null>(null);

  // 模拟播放进度
  useEffect(() => {
    let interval: any;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentTime(prev => {
          if (prev >= duration) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, duration]);

  useEffect(() => {
    if (duration > 0) {
      setProgress((currentTime / duration) * 100);
    }
  }, [currentTime, duration]);

  const handlePlayPause = () => {
    if (!currentSong) {
      // 播放第一首
      setCurrentSong(MOCK_ALBUMS[0].songs[0]);
      setDuration(240);
    }
    setIsPlaying(!isPlaying);
  };

  const handleNext = () => {
    // 下一首逻辑
    setCurrentTime(0);
  };

  const handlePrev = () => {
    // 上一首逻辑
    setCurrentTime(0);
  };

  return (
    <div className="app">
      {/* 图片背景 */}
      <div className="hero-background">
        <img src="/images/hero-bg.jpg" alt="DJ Background" />
        <div className="hero-overlay" />
      </div>

      {/* 顶部导航 */}
      <header className="top-nav">
        <div className="logo">
          <Disc size={32} className="logo-icon" />
          <span className="logo-text">DJMusic Pro</span>
        </div>
        
        <nav className="main-nav">
          <a href="#" className={activeTab === 'home' ? 'active' : ''} onClick={() => setActiveTab('home')}>首页</a>
          <a href="#" className={activeTab === 'category' ? 'active' : ''} onClick={() => setActiveTab('category')}>分类</a>
          <a href="#" className={activeTab === 'rank' ? 'active' : ''} onClick={() => setActiveTab('rank')}>排行榜</a>
          <a href="#" className={activeTab === 'producer' ? 'active' : ''} onClick={() => setActiveTab('producer')}>制作人</a>
          <a href="#" className={activeTab === 'custom' ? 'active' : ''} onClick={() => setActiveTab('custom')}>定制</a>
        </nav>

        <div className="nav-right">
          <div className="search-box">
            <Search size={18} />
            <input type="text" placeholder="搜索歌曲、制作人..." />
          </div>
          {user ? (
            <div className="user-menu">
              <button className="upload-btn" onClick={() => { setAgreementType('upload'); setShowAgreement(true); }}>
                <Upload size={18} /> 上传
              </button>
              <img src={user.avatar} alt={user.username} className="avatar" />
            </div>
          ) : (
            <div className="auth-buttons">
              <button className="btn-login">登录</button>
              <button className="btn-register">注册</button>
            </div>
          )}
        </div>
      </header>

      {/* 侧边栏 */}
      <aside className={`sidebar ${isSidebarOpen ? 'open' : 'closed'}`}>
        <button 
          className="sidebar-toggle"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        >
          {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        
        <div className="sidebar-content">
          <div className="nav-section">
            <h4>发现</h4>
            <a href="#" className="nav-item active">
              <Disc size={18} /> 推荐
            </a>
            <a href="#" className="nav-item">
              <List size={18} /> 歌单
            </a>
            <a href="#" className="nav-item">
              <Music size={18} /> 电台
            </a>
          </div>
          
          <div className="nav-section">
            <h4>我的</h4>
            <a href="#" className="nav-item">
              <Heart size={18} /> 我喜欢的
            </a>
            <a href="#" className="nav-item">
              <Download size={18} /> 下载管理
            </a>
            <a href="#" className="nav-item">
              <ClockIcon size={18} /> 最近播放
            </a>
          </div>

          <div className="nav-section">
            <h4>制作人</h4>
            <a href="#" className="nav-item">
              <Upload size={18} /> 上传歌曲
            </a>
            <a href="#" className="nav-item">
              <Folder size={18} /> 我的作品
            </a>
            <a href="#" className="nav-item">
              <DollarIcon size={18} /> 收入统计
            </a>
          </div>
        </div>
      </aside>

      {/* 主内容区 */}
      <main className="main-content">
        {/* Hero 区域 - 视频全屏，文案左下 */}
        <section className="hero-section">
          <div className="hero-content bottom-left">
            <h1>专业DJ音乐平台</h1>
            <p>3万+ 精品DJ歌曲 · 独家定制 · 车载专辑</p>
            <div className="hero-stats">
              <div className="stat-item">
                <span className="stat-num">30,000+</span>
                <span className="stat-label">歌曲</span>
              </div>
              <div className="stat-item">
                <span className="stat-num">500+</span>
                <span className="stat-label">制作人</span>
              </div>
              <div className="stat-item">
                <span className="stat-num">1000+</span>
                <span className="stat-label">专辑</span>
              </div>
            </div>
            <div className="hero-actions">
              <button className="btn-primary btn-large">
                <Play size={20} fill="white" /> 立即试听
              </button>
              <button className="btn-secondary btn-large">
                <Upload size={20} /> 批量上传
              </button>
            </div>
          </div>
        </section>

        {/* 分类区域 - 下移并放大 */}
        <section className="category-section-large">
          <CategorySection />
        </section>

        {/* 专辑区域 */}
        <AlbumSection />

        {/* 排行榜区域 */}
        <section className="rank-section">
          <h2 className="section-title">
            <List size={28} />
            排行榜
            <div className="rank-tabs">
              <button className="active">周榜</button>
              <button>月榜</button>
              <button>年榜</button>
            </div>
          </h2>
          <div className="rank-list">
            {MOCK_ALBUMS[0].songs.slice(0, 10).map((song, index) => (
              <div 
                key={song.id} 
                className="rank-item"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <span className={`rank-num ${index < 3 ? 'top3' : ''}`}>{index + 1}</span>
                <img src={song.cover} alt={song.title} />
                <div className="rank-info">
                  <h4>{song.title}</h4>
                  <p>{song.artist} · {song.producer}</p>
                </div>
                <div className="rank-stats">
                  <span><Play size={14} /> {song.playCount.toLocaleString()}</span>
                  <span><Download size={14} /> {song.downloadCount.toLocaleString()}</span>
                </div>
                <button className="rank-play"><Play size={20} /></button>
              </div>
            ))}
          </div>
        </section>

        {/* 制作人展示 */}
        <section className="producer-section">
          <h2 className="section-title">
            <User size={28} />
            热门制作人
          </h2>
          <div className="producer-carousel">
            {['DJ King', 'Techno Master', 'Electro Queen', 'Bass Hunter', 'Trance Guru'].map((name, i) => (
              <div key={i} className="producer-card" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="producer-avatar">
                  <img src={`https://picsum.photos/200/200?random=${i + 10}`} alt={name} />
                </div>
                <h4>{name}</h4>
                <p>{Math.floor(Math.random() * 500)} 首作品</p>
                <button className="btn-follow">关注</button>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* 底部播放器 */}
      <Player
        currentSong={currentSong}
        isPlaying={isPlaying}
        onPlayPause={handlePlayPause}
        onNext={handleNext}
        onPrev={handlePrev}
        progress={progress}
        volume={volume}
        onVolumeChange={setVolume}
        currentTime={currentTime}
        duration={duration}
      />

      {/* 协议弹窗 */}
      {showAgreement && (
        <AgreementModal 
          type={agreementType}
          onClose={() => setShowAgreement(false)}
          onAgree={() => {
            if (agreementType === 'upload') {
              setShowUpload(true);
            }
          }}
        />
      )}
      
      {/* 上传弹窗 */}
      {showUpload && <BatchUpload onClose={() => setShowUpload(false)} />}
    </div>
  );
}

// 缺失的图标组件
const ClockIcon = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const DollarIcon = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="12" y1="1" x2="12" y2="23" />
    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
  </svg>
);

export default App;
