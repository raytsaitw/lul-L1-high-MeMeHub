import { useState } from 'react'
import { Search, Image as ImageIcon, Loader2 } from 'lucide-react'
import { searchMemes } from './services/reddit.js'
import './App.css'

function App() {
  const [searchTerm, setSearchTerm] = useState('')
  const [memes, setMemes] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!searchTerm.trim()) return

    setLoading(true)
    setError(null)
    try {
      const { memes: newMemes } = await searchMemes(searchTerm)
      setMemes(newMemes)
      if (newMemes.length === 0) {
        setError("No memes found for that search. Try something else!")
      }
    } catch (err) {
      setError("Failed to fetch memes. Reddit might be acting up.")
    } finally {
      setLoading(false)
    }
  }

  const downloadMeme = async (url, title) => {
      try {
        const response = await fetch(url);
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = `memehub-${title.slice(0, 10).replace(/[^a-z0-9]/gi, '_')}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);
      } catch (e) {
        console.error("Download failed, opening fallback", e);
        window.open(url, '_blank');
      }
  }

  return (
    <div className="app-container">
      <div className="glass-background"></div>
      
      <main className="content">
        <header className="hero-section">
          <h1 className="title">MemeHub</h1>
          <p className="subtitle">Instant access to Reddit's dankest memes</p>
          
          <form onSubmit={handleSearch} className="search-bar-container glass-panel">
            <Search className="search-icon" size={24} />
            <input 
              type="text" 
              placeholder="Enter a topic (e.g. 'cats', 'coding')..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </form>
        </header>

        <section className="results-section">
          {loading && (
             <div className="loading-state glass-panel">
               <Loader2 className="spinner" size={48} />
               <p>Hunting for memes...</p>
             </div>
          )}

          {!loading && error && (
            <div className="error-state glass-panel">
              <p>{error}</p>
            </div>
          )}
          
          {!loading && !error && memes.length > 0 && (
            <div className="meme-grid">
              {memes.map(meme => (
                <div key={meme.id} className="meme-card glass-panel">
                  <img src={meme.url} alt={meme.title} loading="lazy" onClick={() => window.open(meme.url, '_blank')} />
                  <div className="meme-overlay">
                    <h3>{meme.title}</h3>
                    <div className="meme-meta">
                        <span>r/{meme.subreddit}</span>
                        <button 
                            className="download-btn" 
                            onClick={(e) => {
                                e.stopPropagation();
                                downloadMeme(meme.url, meme.title);
                            }}
                        >
                            Download
                        </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && !error && memes.length === 0 && (
            <div className="empty-state glass-panel">
              <ImageIcon size={48} className="empty-icon" />
              <p>Enter a keyword to start laughing.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default App
