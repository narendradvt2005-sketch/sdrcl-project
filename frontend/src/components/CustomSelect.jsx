import React, { useState, useRef, useEffect } from 'react';

export default function CustomSelect({ name, value, onChange, options, variant = 'form', disabled = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const selectedOption = options.find(opt => opt.value === value) || options[0];

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = (e) => {
    e.preventDefault();
    if (!disabled) {
      setIsOpen(prev => !prev);
    }
  };

  const handleSelect = (e, val) => {
    e.preventDefault();
    onChange({ target: { name, value: val } });
    setIsOpen(false);
  };

  return (
    <div 
      className={`custom-select-container variant-${variant} ${disabled ? 'disabled' : ''}`} 
      ref={dropdownRef}
    >
      <button
        type="button"
        className={`custom-select-trigger ${isOpen ? 'open' : ''}`}
        onClick={handleToggle}
        disabled={disabled}
      >
        <span className="custom-select-value">{selectedOption ? selectedOption.label : ''}</span>
        <svg
          className="custom-select-arrow"
          width="12"
          height="12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {isOpen && (
        <div className="custom-select-options">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`custom-select-option ${opt.value === value ? 'selected' : ''}`}
              onClick={(e) => handleSelect(e, opt.value)}
            >
              <span>{opt.label}</span>
              {opt.value === value && (
                <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
