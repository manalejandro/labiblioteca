/**
 * Manejador global de errores para prevenir que epub.js lance excepciones
 * cuando los iframes son destruidos
 */

// Flag para rastrear si estamos en proceso de limpieza
let isCleaningUp = false;

// Función auxiliar para detectar errores de epub.js
const isEpubError = (msg) => {
  const str = msg?.toString() || '';
  return str.includes('getComputedStyle') || 
         str.includes('resizeCheck') ||
         str.includes('_locations') ||
         str.includes('_display') ||
         str.includes('width') ||
         str.includes('iframe') ||
         str.includes('dequeue');
};

// Guardar handlers originales
const originalError = console.error;
const originalWarn = console.warn;
const originalOnError = window.onerror;

// Sobreescribir console.error
console.error = (...args) => {
  if (args.length > 0 && isEpubError(args[0])) {
    return;
  }
  originalError.apply(console, args);
};

// Sobreescribir console.warn
console.warn = (...args) => {
  if (args.length > 0 && isEpubError(args[0])) {
    return;
  }
  originalWarn.apply(console, args);
};

// Capturar errores globales
window.onerror = function(message, source, lineno, colno, error) {
  const isEpub = isEpubError(message) || isEpubError(error?.message) || isEpubError(error?.toString());
  
  if (isEpub) {
    return true;
  }
  
  if (originalOnError) {
    return originalOnError(message, source, lineno, colno, error);
  }
  return false;
};

// Capturar rechazos de promesas
window.addEventListener('unhandledrejection', (event) => {
  const msg = event.reason?.message || event.reason?.toString() || '';
  if (isEpubError(msg) || isEpubError(event.reason)) {
    event.preventDefault();
  }
});

// Parchar getComputedStyle para retornar objeto seguro
const originalGetComputedStyle = window.getComputedStyle;
window.getComputedStyle = function(element, pseudo) {
  try {
    if (!element || !element.ownerDocument) {
      return {
        width: '0px',
        height: '0px',
        display: 'none'
      };
    }
    return originalGetComputedStyle.call(window, element, pseudo);
  } catch (e) {
    return {
      width: '0px',
      height: '0px',
      display: 'none'
    };
  }
};

// Interceptar Object.defineProperty para prevenir errores en setters
const originalDefineProperty = Object.defineProperty;
Object.defineProperty = function(obj, prop, descriptor) {
  try {
    return originalDefineProperty.call(Object, obj, prop, descriptor);
  } catch (e) {
    // Silenciar errores de definición de propiedades
    return obj;
  }
};

// Parchar Reflect.get para manejar accesos fallidos
const originalReflectGet = Reflect.get;
if (originalReflectGet) {
  Reflect.get = function(target, prop, receiver) {
    try {
      return originalReflectGet.call(Reflect, target, prop, receiver);
    } catch (e) {
      if (prop === '_locations') return [];
      if (prop === 'length') return 0;
      if (prop === '_display') return () => {};
      if (prop === 'width') return '0px';
      return undefined;
    }
  };
}

// Exportar la función para permitir control manual
export const setCleaningUp = (value) => {
  isCleaningUp = value;
};

export const isCleanup = () => isCleaningUp;

export default {};
