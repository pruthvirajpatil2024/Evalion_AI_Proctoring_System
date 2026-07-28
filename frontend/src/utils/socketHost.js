// Socket.IO connects to the backend on port 5000. Once the page itself loads
// over HTTPS (local dev with a generated cert, or production), a hardcoded
// http:// target here would be blocked as mixed content - match the page's
// own protocol instead.
export const getSocketHost = () =>
  `${window.location.protocol === 'https:' ? 'https' : 'http'}://${window.location.hostname}:5000`;
