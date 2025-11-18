import React, { useEffect, useRef, useState } from 'react';
import ePub from 'epubjs';
import { 
  FaArrowLeft, 
  FaArrowRight, 
  FaSearchPlus, 
  FaSearchMinus,
  FaTimes,
  FaList,
  FaCog,
  FaShare,
  FaDownload
} from 'react-icons/fa';
import { setCleaningUp } from '../setupErrorHandler';
import '../styles/EpubViewer.css';

/**
 * Componente visor de EPUB con controles de navegación y accesibilidad
 */
const EpubViewer = ({ epubUrl, bookTitle, bookFilename, onClose, onShare }) => {
  const viewerRef = useRef(null);
  const renditionRef = useRef(null);
  const bookRef = useRef(null);
  const isMountedRef = useRef(true);
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [totalSections, setTotalSections] = useState(0);
  const [fontSize, setFontSize] = useState(100);
  const [showToc, setShowToc] = useState(false);
  const [toc, setToc] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [theme, setTheme] = useState('light');

  const handleDownload = async () => {
    try {
      const response = await fetch(epubUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = bookFilename || `${bookTitle}.epub`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Error descargando el archivo:', err);
      alert('Error al descargar el archivo. Intenta de nuevo.');
    }
  };

  useEffect(() => {
    if (!epubUrl || !viewerRef.current) return;

    // Deshabilitar ResizeObserver para prevenir errores infinitos
    const disableResizeObserver = () => {
      if (window.ResizeObserver) {
        window.ResizeObserver = class NoOp {
          constructor() {}
          observe() {}
          unobserve() {}
          disconnect() {}
        };
      }
    };
    disableResizeObserver();

    const loadBook = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Descargar el EPUB desde IPFS como blob
        const response = await fetch(epubUrl);
        
        if (!response.ok) {
          throw new Error(`Error al descargar el EPUB: ${response.status} ${response.statusText}`);
        }
        
        const blob = await response.blob();

        // Crear instancia del libro desde el blob
        const book = ePub(blob);
        bookRef.current = book;

        // Renderizar el libro en modo scroll continuo
        const rendition = book.renderTo(viewerRef.current, {
          width: '100%',
          height: '100%',
          flow: 'scrolled-doc',
          allowScriptedContent: true,
        });

        renditionRef.current = rendition;

        // Mostrar el libro
        await rendition.display();
        
        // Cargar tabla de contenidos y obtener total de secciones
        const navigation = await book.loaded.navigation;
        setToc(navigation.toc);
        
        // Obtener el total de secciones del spine
        const spine = book.spine;
        const total = spine.length;
        setTotalSections(total);

        // Aplicar tema
        applyTheme(rendition, theme);

        // Actualizar ubicación actual - mejor manejo del evento
        rendition.on('relocated', (location) => {
          if (!isMountedRef.current) return;
          setCurrentLocation(location);
        });
        
        // También escuchar el evento de renderizado
        rendition.on('rendered', (section) => {
          if (!isMountedRef.current) return;
          const location = rendition.currentLocation();
          if (location) {
            setCurrentLocation(location);
          }
        });

        setIsLoading(false);
      } catch (err) {
        console.error('Error cargando EPUB:', err);
        setError('Error al cargar el libro. Intenta con otro gateway IPFS.');
        setIsLoading(false);
      }
    };

    loadBook();

    // Cleanup
    return () => {
      isMountedRef.current = false;
      setCleaningUp(true);
      
      try {
        // Eliminar todos los iframes del DOM primero
        const iframes = document.querySelectorAll('iframe[src*="blob:"]');
        iframes.forEach(iframe => {
          try {
            iframe.src = 'about:blank';
            iframe.remove();
          } catch (e) {}
        });

        // Desconectar todos los listeners de rendition
        if (renditionRef.current) {
          try {
            const events = ['relocated', 'rendered', 'resized', 'displayed', 'orientationchange', 'layout'];
            events.forEach(event => {
              try {
                renditionRef.current.off(event);
              } catch (e) {}
            });
            
            // Destruir manager de vistas
            if (renditionRef.current.manager) {
              try {
                renditionRef.current.manager.destroy?.();
              } catch (e) {}
            }
            
            // Destruir rendition
            renditionRef.current.destroy?.();
          } catch (err) {
            // Silenciar
          }
          renditionRef.current = null;
        }
        
        // Destruir libro
        if (bookRef.current) {
          try {
            bookRef.current.destroy?.();
          } catch (err) {
            // Silenciar
          }
          bookRef.current = null;
        }
        
        // Limpiar el contenedor
        if (viewerRef.current) {
          viewerRef.current.innerHTML = '';
          viewerRef.current.remove();
        }
      } catch (e) {
        // Silenciar cualquier error
      } finally {
        setCleaningUp(false);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [epubUrl]);

  // Aplicar tema al libro
  useEffect(() => {
    if (renditionRef.current) {
      applyTheme(renditionRef.current, theme);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);

  // Aplicar tamaño de fuente
  useEffect(() => {
    if (renditionRef.current) {
      renditionRef.current.themes.fontSize(`${fontSize}%`);
    }
  }, [fontSize]);

  const applyTheme = (rendition, selectedTheme) => {
    if (selectedTheme === 'dark') {
      rendition.themes.override('color', '#e0e0e0');
      rendition.themes.override('background', '#1a1a1a');
    } else if (selectedTheme === 'sepia') {
      rendition.themes.override('color', '#5b4636');
      rendition.themes.override('background', '#f4ecd8');
    } else {
      rendition.themes.override('color', '#000');
      rendition.themes.override('background', '#fff');
    }
  };

  const nextPage = () => {
    if (renditionRef.current) {
      renditionRef.current.next();
      // Actualizar ubicación manualmente
      setTimeout(() => {
        const location = renditionRef.current.currentLocation();
        if (location) {
          setCurrentLocation(location);
        }
      }, 300);
    }
  };

  const prevPage = () => {
    if (renditionRef.current) {
      renditionRef.current.prev();
      // Actualizar ubicación manualmente
      setTimeout(() => {
        const location = renditionRef.current.currentLocation();
        if (location) {
          setCurrentLocation(location);
        }
      }, 300);
    }
  };

  const increaseFontSize = () => {
    setFontSize((prev) => Math.min(prev + 10, 200));
  };

  const decreaseFontSize = () => {
    setFontSize((prev) => Math.max(prev - 10, 50));
  };

  const goToChapter = (href) => {
    if (renditionRef.current) {
      renditionRef.current.display(href);
      setShowToc(false);
    }
  };

  if (error) {
    return (
      <div className="epub-viewer">
        <div className="viewer-header">
          <h2>{bookTitle}</h2>
          <button onClick={onClose} className="close-button" aria-label="Cerrar visor">
            <FaTimes />
          </button>
        </div>
        <div className="error-message">
          <p>{error}</p>
          <button onClick={onClose} className="btn-primary">
            Volver al catálogo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="epub-viewer">
      <div className="viewer-header">
        <div className="viewer-title">
          <h2>{bookTitle}</h2>
        </div>
        <div className="viewer-controls">
          <button
            onClick={handleDownload}
            className="control-button"
            aria-label="Descargar libro"
            title="Descargar EPUB"
          >
            <FaDownload />
          </button>
          <button
            onClick={onShare}
            className="control-button"
            aria-label="Compartir libro"
            title="Compartir"
          >
            <FaShare />
          </button>
          <button
            onClick={() => setShowToc(!showToc)}
            className="control-button"
            aria-label="Tabla de contenidos"
            title="Tabla de contenidos"
          >
            <FaList />
          </button>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="control-button"
            aria-label="Configuración"
            title="Configuración"
          >
            <FaCog />
          </button>
          <button
            onClick={onClose}
            className="close-button"
            aria-label="Cerrar visor"
            title="Cerrar"
          >
            <FaTimes />
          </button>
        </div>
      </div>

      {showToc && toc.length > 0 && (
        <div className="toc-panel">
          <h3>Tabla de Contenidos</h3>
          <ul className="toc-list">
            {toc.map((item, index) => (
              <li key={index}>
                <button
                  onClick={() => goToChapter(item.href)}
                  className="toc-item"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {showSettings && (
        <div className="settings-panel">
          <h3>Configuración</h3>
          
          <div className="setting-group">
            <label>Tamaño de fuente: {fontSize}%</label>
            <div className="font-controls">
              <button onClick={decreaseFontSize} aria-label="Reducir fuente">
                <FaSearchMinus />
              </button>
              <button onClick={increaseFontSize} aria-label="Aumentar fuente">
                <FaSearchPlus />
              </button>
            </div>
          </div>

          <div className="setting-group">
            <label>Tema:</label>
            <div className="theme-buttons">
              <button
                className={`theme-btn ${theme === 'light' ? 'active' : ''}`}
                onClick={() => setTheme('light')}
              >
                Claro
              </button>
              <button
                className={`theme-btn ${theme === 'sepia' ? 'active' : ''}`}
                onClick={() => setTheme('sepia')}
              >
                Sepia
              </button>
              <button
                className={`theme-btn ${theme === 'dark' ? 'active' : ''}`}
                onClick={() => setTheme('dark')}
              >
                Oscuro
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="viewer-content">
        {isLoading && (
          <div className="loading-overlay">
            <div className="spinner"></div>
            <p>Cargando libro desde IPFS...</p>
          </div>
        )}
        <div ref={viewerRef} className="epub-container" />
      </div>

      <div className="viewer-footer">
        <button
          onClick={prevPage}
          className="nav-button"
          aria-label="Página anterior"
          disabled={isLoading}
        >
          <FaArrowLeft /> Anterior
        </button>
        
        <div className="page-info">
          {currentLocation && currentLocation.start && totalSections > 0 ? (
            <span>
              Sección {currentLocation.start.index + 1} de {totalSections} ({Math.round(((currentLocation.start.index + 1) / totalSections) * 100)}%)
            </span>
          ) : (
            <span>Iniciando lectura...</span>
          )}
        </div>

        <button
          onClick={nextPage}
          className="nav-button"
          aria-label="Página siguiente"
          disabled={isLoading}
        >
          Siguiente <FaArrowRight />
        </button>
      </div>
    </div>
  );
};

export default EpubViewer;
