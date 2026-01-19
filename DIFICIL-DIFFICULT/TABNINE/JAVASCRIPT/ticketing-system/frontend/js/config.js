const CONFIG = {
    API_BASE_URL: 'http://localhost:3000/api',
    HOLD_DURATION: 10 * 60 * 1000, // 10 minutos en milisegundos
    TIMER_WARNING_THRESHOLD: 2 * 60 * 1000, // 2 minutos
    TOAST_DURATION: 5000,
    SSE_RECONNECT_INTERVAL: 3000,
    MAX_SEATS_PER_ORDER: 10
};

// Exportar para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONFIG;
}