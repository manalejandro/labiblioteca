/**
 * Utilidad para parsear el catálogo HTML de IPFS y extraer información de libros EPUB
 */

/**
 * Extrae la información de los libros EPUB del HTML de IPFS
 * @param {string} htmlContent - Contenido HTML del catálogo IPFS
 * @returns {Array} Array de objetos con información de los libros
 */
export const parseIPFSCatalog = (htmlContent) => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlContent, 'text/html');
  const books = [];
  const seenHashes = new Set();
  
  // Buscar todos los enlaces que terminen en .epub y NO sean de clase ipfs-hash (los acortados)
  const links = doc.querySelectorAll('a[href*=".epub"]:not(.ipfs-hash)');
  
  links.forEach(link => {
    const href = link.getAttribute('href');
    if (!href || !href.endsWith('.epub')) return;
    
    // Extraer el nombre del archivo (ya viene decodificado en el textContent)
    const filename = link.textContent.trim();
    
    // Buscar el hash IPFS completo del archivo individual
    // La estructura es divs, no una tabla, así que buscamos el siguiente enlace con clase ipfs-hash
    let ipfsHash = '';
    
    // Buscar en el contenedor padre y luego en el siguiente elemento
    const parentDiv = link.closest('div');
    if (parentDiv) {
      // Buscar en los siguientes elementos hermanos
      let nextElement = parentDiv.nextElementSibling;
      while (nextElement && !ipfsHash) {
        const hashLink = nextElement.querySelector('a.ipfs-hash');
        if (hashLink) {
          const hashHref = hashLink.getAttribute('href');
          const match = hashHref.match(/\/ipfs\/([^?]+)/);
          if (match) {
            ipfsHash = match[1];
            break;
          }
        }
        nextElement = nextElement.nextElementSibling;
      }
    }
    
    // Si no encontramos el hash IPFS individual, no agregamos el libro
    if (!ipfsHash) return;
    
    // Evitar duplicados usando el hash IPFS
    if (seenHashes.has(ipfsHash)) return;
    seenHashes.add(ipfsHash);
    
    // Extraer información del nombre del archivo
    const titleMatch = filename.match(/^(.+?)\s*\[(\d+)\]/);
    const title = titleMatch ? titleMatch[1].trim() : filename.replace('.epub', '');
    
    books.push({
      id: ipfsHash,
      filename,
      title,
      ipfsHash,
      href,
    });
  });
  
  return books;
};

/**
 * Lista de gateways IPFS públicos
 */
export const IPFS_GATEWAYS = [
  { name: 'EU Orbitor', url: 'https://eu.orbitor.dev' },
  { name: 'IPFS Orbitor', url: 'https://ipfs.orbitor.dev' },
  { name: 'IPFS.io', url: 'https://ipfs.io' },
  { name: 'Dweb.link', url: 'https://dweb.link' },
  { name: 'APAC Orbitor', url: 'https://apac.orbitor.dev' },
  { name: 'Storry.tv', url: 'https://storry.tv' },
  { name: 'LATAM Orbitor', url: 'https://latam.orbitor.dev' },
  { name: 'Pinata Cloud', url: 'https://gateway.pinata.cloud' },
  { name: 'DGet', url: 'https://dget.top' },
];

/**
 * Construye la URL completa del EPUB basándose en el gateway seleccionado
 * @param {string} ipfsHash - Hash IPFS del archivo
 * @param {string} gatewayUrl - URL del gateway IPFS
 * @returns {string} URL completa del archivo
 */
export const buildEpubUrl = (ipfsHash, gatewayUrl) => {
  return `${gatewayUrl}/ipfs/${ipfsHash}`;
};
