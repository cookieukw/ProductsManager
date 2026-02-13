import React, { type ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
}

const Card: React.FC<CardProps> = ({ children, className = "" }) => (
  <div
    className={`bg-card text-card-foreground rounded-xl shadow-sm border border-border ${className}`}
  >
    {children}
  </div>
);

export default Card;
