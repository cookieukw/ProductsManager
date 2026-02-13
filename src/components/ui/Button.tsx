import React, { type ReactNode, type ComponentType } from "react";

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  icon?: ComponentType<{ size?: number; className?: string }>;
  className?: string;
  disabled?: boolean;
  title?: string;
  type?: "button" | "submit" | "reset";
}

const Button: React.FC<ButtonProps> = ({
  children,
  onClick,
  variant = "primary",
  icon: Icon,
  className = "",
  disabled = false,
  title = "",
  type = "button",
}) => {
  const variants = {
    primary:
      "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm active:bg-emerald-800",
    secondary:
      "bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 shadow-sm active:bg-slate-100",
    danger:
      "bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 active:bg-red-200",
    ghost:
      "bg-transparent hover:bg-slate-100 text-slate-600 active:bg-slate-200",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors touch-manipulation disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    >
      {Icon && <Icon size={18} />}
      {children}
    </button>
  );
};

export default Button;
