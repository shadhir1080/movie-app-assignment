import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [movies, setMovies] = useState([]);
  const [selectedMovieId, setSelectedMovieId] = useState(null);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [error, setError] = useState(null);
  const [errorDetail, setErrorDetail] = useState(null);

  // Sorting & Pagination States
  const [sortBy, setSortBy] = useState('vote_average');
  const [order, setOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  // Favorites state loaded from localStorage
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem('cineverse_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  // Sync favorites to localStorage
  useEffect(() => {
    localStorage.setItem('cineverse_favorites', JSON.stringify(favorites));
  }, [favorites]);

  // Fetch list of movies on mount
  useEffect(() => {
    async function fetchMovies() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch('/api/movies');
        const payload = await response.json();
        if (response.ok) {
          setMovies(payload.data || []);
        } else {
          setError(payload.error || 'Failed to fetch movies');
        }
      } catch (err) {
        setError('Failed to fetch movies. Please verify that the server is running.');
      } finally {
        setIsLoading(false);
      }
    }
    fetchMovies();
  }, []);

  // Fetch details of a single movie when selectedMovieId changes
  useEffect(() => {
    if (!selectedMovieId) {
      setSelectedMovie(null);
      return;
    }
    async function fetchMovieDetail() {
      setIsLoadingDetail(true);
      setErrorDetail(null);
      try {
        const response = await fetch(`/api/movies/${selectedMovieId}`);
        const payload = await response.json();
        if (response.ok) {
          setSelectedMovie(payload.data);
        } else {
          setErrorDetail(payload.error || 'Failed to fetch movie details');
        }
      } catch (err) {
        setErrorDetail('Failed to fetch movie details.');
      } finally {
        setIsLoadingDetail(false);
      }
    }
    fetchMovieDetail();
  }, [selectedMovieId]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, sortBy, order, showFavoritesOnly]);

  // Toggle favorite helper
  const toggleFavorite = (id, e) => {
    if (e) e.stopPropagation();
    if (favorites.includes(id)) {
      setFavorites(favorites.filter(favId => favId !== id));
    } else {
      setFavorites([...favorites, id]);
    }
  };

  // Parse and localize release date (Format: DD/MM/YY in source JSON)
  const formatReleaseDate = (dateStr) => {
    if (!dateStr) return 'Unknown';
    const parts = dateStr.split('/');
    if (parts.length !== 3) return dateStr;
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1; // 0-indexed in JS Date
    let year = parseInt(parts[2], 10);
    // Handle two-digit year parsing
    if (year < 50) {
      year += 2000;
    } else if (year < 100) {
      year += 1900;
    }
    const dateObj = new Date(year, month, day);
    return dateObj.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Format runtime in minutes and show calculated hours/minutes
  const formatRuntime = (minutes) => {
    if (!minutes && minutes !== 0) return 'N/A';
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hrs > 0) {
      return `${minutes} minutes (${hrs}h ${mins}m)`;
    }
    return `${minutes} minutes`;
  };

  // Filter movies by search query and favorites toggle
  const filteredMovies = movies.filter(movie => {
    const query = searchQuery.toLowerCase();
    const titleMatch = movie.title ? movie.title.toLowerCase().includes(query) : false;
    const taglineMatch = movie.tagline ? movie.tagline.toLowerCase().includes(query) : false;
    const matchesSearch = titleMatch || taglineMatch;

    if (showFavoritesOnly) {
      return matchesSearch && favorites.includes(movie.id);
    }
    return matchesSearch;
  });

  // Sort movies list
  const sortedMovies = [...filteredMovies].sort((a, b) => {
    let valA = a[sortBy];
    let valB = b[sortBy];

    if (sortBy === 'release_date') {
      const parseDate = (dStr) => {
        if (!dStr) return 0;
        const parts = dStr.split('/');
        if (parts.length !== 3) return 0;
        const day = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        let year = parseInt(parts[2], 10);
        if (year < 50) year += 2000;
        else if (year < 100) year += 1900;
        return new Date(year, month, day).getTime();
      };
      valA = parseDate(valA);
      valB = parseDate(valB);
    }

    if (valA === undefined || valA === null) return 1;
    if (valB === undefined || valB === null) return -1;

    const modifier = order === 'asc' ? 1 : -1;
    if (typeof valA === 'string') {
      return valA.localeCompare(valB) * modifier;
    }
    return (valA - valB) * modifier;
  });

  // Paginated subset
  const paginatedMovies = sortedMovies.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(sortedMovies.length / itemsPerPage);

  // Get color badge based on rating
  const getRatingBadgeClass = (rating) => {
    if (rating >= 7.5) return 'rating-high';
    if (rating >= 6.0) return 'rating-medium';
    return 'rating-low';
  };

  return (
    <div className="App">
      <header className="app-header">
        <div className="header-container">
          <h1 className="logo-text" onClick={() => { setSelectedMovieId(null); setShowFavoritesOnly(false); }}>
            🎥 CINE<span className="logo-highlight">VERSE</span>
          </h1>
          <p className="logo-subtitle">Your Ultimate Movie Dashboard</p>
        </div>
      </header>

      <main className="app-content">
        {selectedMovieId ? (
          /* SINGLE MOVIE DETAILS SCREEN */
          <div className="detail-view-container">
            <button className="back-btn" onClick={() => setSelectedMovieId(null)}>
              <span className="back-arrow">←</span> Back to Movies
            </button>

            {isLoadingDetail && <div className="loading-spinner">Loading movie details...</div>}
            {errorDetail && <div className="error-message">{errorDetail}</div>}

            {selectedMovie && (
              <div className="movie-detail-card">
                <div className="detail-header-block">
                  <div className="detail-header-meta">
                    <span className="detail-status-pill">{selectedMovie.status || 'N/A'}</span>
                    <button 
                      className={`favorite-action-btn ${favorites.includes(selectedMovie.id) ? 'active' : ''}`}
                      onClick={() => toggleFavorite(selectedMovie.id)}
                      title={favorites.includes(selectedMovie.id) ? "Remove from Favorites" : "Add to Favorites"}
                    >
                      {favorites.includes(selectedMovie.id) ? '★ Favorited' : '☆ Add Favorite'}
                    </button>
                  </div>
                  <h2 className="detail-title">{selectedMovie.title}</h2>
                  {selectedMovie.original_title && selectedMovie.original_title !== selectedMovie.title && (
                    <p className="detail-original-title">Original Title: {selectedMovie.original_title}</p>
                  )}
                  {selectedMovie.tagline && (
                    <p className="detail-tagline">"{selectedMovie.tagline}"</p>
                  )}
                </div>

                <div className="detail-grid">
                  <div className="detail-info-pane">
                    <div className="info-item">
                      <span className="info-label">Rating</span>
                      <div className="info-value rating-value-block">
                        <span className={`rating-chip ${getRatingBadgeClass(selectedMovie.vote_average)}`}>
                          ★ {selectedMovie.vote_average ? selectedMovie.vote_average.toFixed(1) : 'N/A'}
                        </span>
                        <span className="vote-count-label">({selectedMovie.vote_count || 0} votes)</span>
                      </div>
                    </div>

                    <div className="info-item">
                      <span className="info-label">Release Date</span>
                      <span className="info-value">{formatReleaseDate(selectedMovie.release_date)}</span>
                    </div>

                    <div className="info-item">
                      <span className="info-label">Runtime</span>
                      <span className="info-value">{formatRuntime(selectedMovie.runtime)}</span>
                    </div>

                    <div className="info-item">
                      <span className="info-label">Movie ID</span>
                      <span className="info-value code-font">#{selectedMovie.id}</span>
                    </div>
                  </div>

                  <div className="detail-overview-pane">
                    <h3 className="pane-title">Overview</h3>
                    <p className="overview-text">
                      {selectedMovie.overview || "No overview available for this movie."}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* MOVIES LIST SCREEN (SHOWN INITIALLY) */
          <div className="list-view-container">
            
            {/* Dashboard Control Section */}
            <div className="dashboard-controls">
              
              {/* Search input */}
              <div className="search-bar-wrapper">
                <span className="search-icon">🔍</span>
                <input
                  type="text"
                  placeholder="Search movies by title or tagline..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="search-input"
                />
                {searchQuery && (
                  <button className="clear-search-btn" onClick={() => setSearchQuery('')}>
                    ✕
                  </button>
                )}
              </div>

              {/* Advanced controls (Sort and Favorites) */}
              <div className="filter-controls-group">
                <div className="sort-control">
                  <label htmlFor="sortBy" className="control-label">Sort By:</label>
                  <select 
                    id="sortBy" 
                    value={sortBy} 
                    onChange={(e) => setSortBy(e.target.value)}
                    className="control-select"
                  >
                    <option value="vote_average">Rating</option>
                    <option value="title">Title</option>
                    <option value="release_date">Release Date</option>
                    <option value="runtime">Runtime</option>
                  </select>

                  <button 
                    className="order-toggle-btn"
                    onClick={() => setOrder(order === 'asc' ? 'desc' : 'asc')}
                    title={order === 'asc' ? "Sort Descending" : "Sort Ascending"}
                  >
                    {order === 'asc' ? '▲ Asc' : '▼ Desc'}
                  </button>
                </div>

                <button 
                  className={`favorites-toggle-btn ${showFavoritesOnly ? 'active' : ''}`}
                  onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
                >
                  <span className="star-icon">{showFavoritesOnly ? '★' : '☆'}</span> 
                  Favorites Only ({favorites.length})
                </button>
              </div>

            </div>

            {/* Results metadata bar */}
            <div className="results-metadata">
              <span className="results-count">
                Showing {paginatedMovies.length} of {sortedMovies.length} {sortedMovies.length === 1 ? 'movie' : 'movies'}
                {showFavoritesOnly && " (from favorites)"}
              </span>
            </div>

            {isLoading && <div className="loading-spinner">Loading awesome movies...</div>}
            {error && <div className="error-message">{error}</div>}

            {!isLoading && !error && sortedMovies.length === 0 && (
              <div className="no-results">
                <p>{showFavoritesOnly ? "You haven't added any favorites matching this criteria yet." : "No movies matched your filters."}</p>
                <button 
                  onClick={() => { setSearchQuery(''); setShowFavoritesOnly(false); setSortBy('vote_average'); setOrder('desc'); }} 
                  className="reset-search-btn"
                >
                  Reset Filters
                </button>
              </div>
            )}

            {/* Movies Grid */}
            <div className="movie-grid">
              {paginatedMovies.map((movie) => (
                <div
                  key={movie.id}
                  className="movie-card"
                  onClick={() => setSelectedMovieId(movie.id)}
                >
                  <div className="card-rating-badge-container">
                    <button 
                      className={`card-favorite-btn ${favorites.includes(movie.id) ? 'active' : ''}`}
                      onClick={(e) => toggleFavorite(movie.id, e)}
                      title={favorites.includes(movie.id) ? "Remove from Favorites" : "Add to Favorites"}
                    >
                      {favorites.includes(movie.id) ? '★' : '☆'}
                    </button>
                    <span className={`card-rating-badge ${getRatingBadgeClass(movie.vote_average)}`}>
                      ★ {movie.vote_average ? movie.vote_average.toFixed(1) : '0.0'}
                    </span>
                  </div>
                  <div className="card-body">
                    <h3 className="card-title">{movie.title}</h3>
                    <p className="card-tagline">
                      {movie.tagline ? `"${movie.tagline}"` : <span className="no-tagline">No tagline provided</span>}
                    </p>
                  </div>
                  <div className="card-footer">
                    <span className="view-details-link">View Details →</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="pagination-container">
                <button 
                  className="pagination-btn" 
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  &larr; Prev
                </button>
                
                <div className="pagination-numbers">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(num => (
                    <button
                      key={num}
                      className={`pagination-number-btn ${currentPage === num ? 'active' : ''}`}
                      onClick={() => setCurrentPage(num)}
                    >
                      {num}
                    </button>
                  ))}
                </div>

                <button 
                  className="pagination-btn" 
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  Next &rarr;
                </button>
              </div>
            )}

          </div>
        )}
      </main>

      <footer className="app-footer">
        <p>© 2026 CineVerse App. Powered by React + Express.</p>
      </footer>
    </div>
  );
}

export default App;
