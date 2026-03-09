const RoomService = {
  occupyRoom: (room) => {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    return {
      ...room,
      status: 'occupied',
      entryTime: time,
      time: time,
      products: []
    };
  },
  
  calculateDuration: (entryTime, exitTime) => {
    if (!entryTime || !exitTime) return 0;
    const [eh, em, es] = entryTime.split(':').map(Number);
    const [xh, xm, xs] = exitTime.split(':').map(Number);
    const entrySeconds = eh * 3600 + em * 60 + es;
    const exitSeconds = xh * 3600 + xm * 60 + xs;
    return Math.round((exitSeconds - entrySeconds) / 60);
  },

  calculateTotal: (products, hourlyRate) => {
    const productsTotal = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);
    return productsTotal + hourlyRate;
  },

  generateInvoiceNumber: () => {
    return Math.floor(10000 + Math.random() * 90000);
  }
};

export default RoomService;