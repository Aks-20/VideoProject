/**
 * RTSP Livestream Overlay Application - Main React Component
 * 
 * This component provides a video player interface with overlay management capabilities.
 * Features:
 * - HLS video streaming support (for RTSP streams converted to HLS)
 * - Real-time overlay creation, positioning, and resizing
 * - Text and image overlay support
 * - Persistent storage via backend API
 */

import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Rnd } from 'react-rnd';
import './App.css';

// Type definitions for overlay management
type OverlayType = 'text' | 'image';

interface Overlay {
  id: string;
  type: OverlayType;
  content: string;  // Text content or image URL
  x: number;        // X position on video
  y: number;        // Y position on video
  width: number;    // Overlay width in pixels
  height: number;   // Overlay height in pixels
}

// Backend API base URL - change this if backend runs on different port/host
const API_BASE = 'http://localhost:5000';

const App: React.FC = () => {
  // ============================================================================
  // React Hooks and State Management
  // ============================================================================
  
  // Reference to the video element for direct DOM manipulation
  const videoRef = useRef<HTMLVideoElement | null>(null);
  
  // Current active stream URL (used for video playback)
  const [streamUrl, setStreamUrl] = useState('');
  
  // Input field value for stream URL (before saving)
  const [inputStreamUrl, setInputStreamUrl] = useState('');
  
  // Array of all overlays displayed on the video
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  
  // Form state for creating new overlays
  const [newOverlayType, setNewOverlayType] = useState<OverlayType>('text');
  const [newOverlayContent, setNewOverlayContent] = useState('');

  // ============================================================================
  // Effect: Load initial data from backend on component mount
  // ============================================================================
  
  useEffect(() => {
    /**
     * On component mount, fetch:
     * 1. Saved stream URL from settings
     * 2. All existing overlays from database
     */
    fetch(`${API_BASE}/api/settings/stream-url`)
      .then((res) => res.json())
      .then((data) => {
        if (data.streamUrl) {
          setStreamUrl(data.streamUrl);
          setInputStreamUrl(data.streamUrl);
        }
      })
      .catch(() => {});  // Silently fail if backend is not available

    fetch(`${API_BASE}/api/overlays`)
      .then((res) => res.json())
      .then((data) => setOverlays(data))
      .catch(() => {});  // Silently fail if backend is not available
  }, []);  // Empty dependency array: run only once on mount

  // ============================================================================
  // Effect: Initialize video player when stream URL changes
  // ============================================================================
  
  useEffect(() => {
    /**
     * Sets up video playback based on stream URL.
     * - For HLS streams (.m3u8): Uses hls.js library for browser compatibility
     * - For other formats: Uses native HTML5 video element
     */
    const video = videoRef.current;
    if (!video || !streamUrl) return;

    // Check if HLS.js is supported and URL is HLS format
    if (Hls.isSupported() && streamUrl.endsWith('.m3u8')) {
      // Initialize HLS player for .m3u8 streams
      const hls = new Hls();
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      
      // Start playback when manifest is parsed
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video
          .play()
          .catch(() => {
            // Autoplay might be blocked by browser; user can press play manually
          });
      });
      
      // Cleanup: destroy HLS instance when component unmounts or URL changes
      return () => {
        hls.destroy();
      };
    } else {
      // Fallback: use native HTML5 video for non-HLS streams
      video.src = streamUrl;
      video
        .play()
        .catch(() => {
          // Autoplay might be blocked by browser; user can press play manually
        });
    }
  }, [streamUrl]);  // Re-run when streamUrl changes

  // ============================================================================
  // Event Handlers
  // ============================================================================
  
  /**
   * Saves the stream URL to backend and updates the video player.
   * Called when user clicks "Set Stream URL" button.
   */
  const handleSaveStreamUrl = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/settings/stream-url`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ streamUrl: inputStreamUrl }),
      });
      const data = await res.json();
      setStreamUrl(data.streamUrl);  // Update stream URL triggers video re-initialization
    } catch (e) {
      console.error(e);
    }
  };

  /**
   * Creates a new overlay and adds it to the video.
   * Validates that content is not empty before creating.
   */
  const handleCreateOverlay = async () => {
    if (!newOverlayContent.trim()) return;  // Prevent empty overlays
    try {
      const res = await fetch(`${API_BASE}/api/overlays`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: newOverlayType,
          content: newOverlayContent,
          x: 50,      // Default position
          y: 50,
          width: 200, // Default dimensions
          height: 60,
        }),
      });
      const data = await res.json();
      // Add new overlay to state (optimistic update)
      setOverlays((prev) => [...prev, data]);
      setNewOverlayContent('');  // Clear input field
    } catch (e) {
      console.error(e);
    }
  };

  /**
   * Updates an existing overlay (position, size, content, etc.).
   * Used when user drags or resizes an overlay.
   * 
   * @param id - Overlay ID to update
   * @param partial - Partial overlay object with fields to update
   */
  const handleUpdateOverlay = async (id: string, partial: Partial<Overlay>) => {
    try {
      const current = overlays.find((o) => o.id === id);
      if (!current) return;
      
      // Merge current overlay with partial updates
      const payload = { ...current, ...partial };
      
      const res = await fetch(`${API_BASE}/api/overlays/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      
      // Update overlay in state with server response
      setOverlays((prev) => prev.map((o) => (o.id === id ? data : o)));
    } catch (e) {
      console.error(e);
    }
  };

  /**
   * Deletes an overlay from the database and removes it from the UI.
   * 
   * @param id - Overlay ID to delete
   */
  const handleDeleteOverlay = async (id: string) => {
    try {
      await fetch(`${API_BASE}/api/overlays/${id}`, {
        method: 'DELETE',
      });
      // Remove overlay from state (optimistic update)
      setOverlays((prev) => prev.filter((o) => o.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  // ============================================================================
  // Render: Main UI Layout
  // ============================================================================
  
  return (
    <div className="app-root">
      <h1>RTSP Livestream Overlay App</h1>
      <div className="layout">
        {/* Left side: Video player with overlays */}
        <div className="video-section">
          {/* Stream URL input controls */}
          <div className="stream-controls">
            <input
              type="text"
              placeholder="Enter RTSP or HLS URL"
              value={inputStreamUrl}
              onChange={(e) => setInputStreamUrl(e.target.value)}
            />
            <button onClick={handleSaveStreamUrl}>Set Stream URL</button>
          </div>
          
          {/* Video container with overlay layer */}
          <div className="video-wrapper">
            {/* HTML5 video element for playback */}
            <video
              ref={videoRef}
              controls          // Show native video controls (play, pause, volume, etc.)
              autoPlay          // Attempt to start playback automatically
              crossOrigin="anonymous"  // Enable CORS for cross-origin resources
              muted             // Muted by default (required for autoplay in most browsers)
              className="video-element"
            />
            
            {/* Overlay layer: positioned absolutely over the video */}
            <div className="overlay-layer">
              {overlays.map((overlay) => (
                <Rnd
                  key={overlay.id}
                  // react-rnd: Makes overlays draggable and resizable
                  size={{ width: overlay.width, height: overlay.height }}
                  position={{ x: overlay.x, y: overlay.y }}
                  bounds="parent"  // Constrain dragging within video container
                  // Update position when user stops dragging
                  onDragStop={(_, d) => {
                    handleUpdateOverlay(overlay.id, { x: d.x, y: d.y });
                  }}
                  // Update size and position when user stops resizing
                  onResizeStop={(_, __, ref, ___, position) => {
                    handleUpdateOverlay(overlay.id, {
                      width: ref.offsetWidth,
                      height: ref.offsetHeight,
                      x: position.x,
                      y: position.y,
                    });
                  }}
                  className="overlay-item"
                >
                  <div className="overlay-inner">
                    {/* Delete button for removing overlay */}
                    <button
                      className="overlay-delete"
                      onClick={() => handleDeleteOverlay(overlay.id)}
                    >
                      ×
                    </button>
                    {/* Render text or image based on overlay type */}
                    {overlay.type === 'text' ? (
                      <span>{overlay.content}</span>
                    ) : (
                      <img
                        src={overlay.content}
                        alt="overlay"
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    )}
                  </div>
                </Rnd>
              ))}
            </div>
          </div>
        </div>
        
        {/* Right side: Overlay creation form */}
        <div className="sidebar">
          <h2>Create Overlay</h2>
          <label>
            Type:
            <select
              value={newOverlayType}
              onChange={(e) => setNewOverlayType(e.target.value as OverlayType)}
            >
              <option value="text">Text</option>
              <option value="image">Image URL</option>
            </select>
          </label>
          <label>
            {newOverlayType === 'text' ? 'Text:' : 'Image URL:'}
            <input
              type="text"
              value={newOverlayContent}
              onChange={(e) => setNewOverlayContent(e.target.value)}
            />
          </label>
          <button onClick={handleCreateOverlay}>Add Overlay</button>
          <div className="help-text">
            <p>
              Drag overlays directly on the video and resize them using the corners.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
