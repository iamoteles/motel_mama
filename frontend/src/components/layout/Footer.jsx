import React from 'react';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  
  return (
    <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-2 text-center text-sm">
      Barranquilla - Colombia © {currentYear}
    </div>
  );
};

export default Footer;