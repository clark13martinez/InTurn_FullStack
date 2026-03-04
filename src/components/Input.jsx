function Input({ 
    label, 
    type = "text", 
    value, 
    onChange, 
    error, 
    placeholder,
    required = false,
    icon,        // Added to support the icons from LoginPage
    name,        // CRITICAL: Added name prop
    ...props     // Captures any other standard input attributes
  }) {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-sm text-gray-700 dark:text-slate-300 font-semibold mb-1.5 ml-1">
            {label} {required && <span className="text-red-500">*</span>}
          </label>
        )}
        <div className="relative flex items-center">
          {icon && (
            <div className="absolute left-4 text-slate-400">
              {icon}
            </div>
          )}
          <input 
            name={name}
            type={type}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            required={required}
            {...props}
            className={`w-full bg-white dark:bg-slate-800/50 border rounded-lg py-2.5 transition-all outline-none text-slate-700 dark:text-white dark:placeholder-slate-500
              ${icon ? 'pl-11' : 'pl-4'} pr-4
              ${error 
                ? 'border-red-500 focus:ring-1 focus:ring-red-500' 
                : 'border-slate-200 dark:border-slate-700 focus:border-[#5FA2A2] focus:ring-1 focus:ring-[#5FA2A2]'
              }`}
          />
        </div>
        {error && <p className="text-red-500 text-[11px] mt-1 ml-1 font-medium">{error}</p>}
      </div>
    );
  }
  
  export default Input;