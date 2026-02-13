import React from "react";
import { X } from "lucide-react";
import Button from "./ui/Button";
import { formatMoney } from "../utils/format";
import type { Product } from "../types";

interface AdjustModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (e: React.FormEvent<HTMLFormElement>) => void;
  product: Product | null;
}

const AdjustModal: React.FC<AdjustModalProps> = ({
  isOpen,
  onClose,
  onSave,
  product,
}) => {
  if (!isOpen || !product) return null;

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card text-card-foreground rounded-xl shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in duration-200 border border-border">
        <div className="bg-muted/50 px-6 py-4 border-b border-border flex justify-between items-center">
          <div>
            <h3 className="font-bold text-foreground">Produto Encontrado</h3>
            <p className="text-sm text-muted-foreground truncate max-w-[200px]">
              {product.name}
            </p>
          </div>
          <button onClick={onClose}>
            <X
              size={20}
              className="text-muted-foreground hover:text-foreground"
            />
          </button>
        </div>

        <form onSubmit={onSave} className="p-6">
          <div className="text-center mb-6">
            <div className="text-3xl font-bold text-primary">
              {formatMoney(product.price)}
            </div>
            <div className="text-sm text-muted-foreground">
              por {product.unit}
            </div>
            <div className="mt-2 text-sm bg-muted inline-block px-3 py-1 rounded-full text-muted-foreground">
              Em estoque: <strong>{product.quantity}</strong>
            </div>
          </div>

          <div className="flex p-1 bg-muted rounded-lg mb-6">
            <label className="flex-1 cursor-pointer">
              <input
                type="radio"
                name="type"
                value="entry"
                className="peer hidden"
                defaultChecked
              />
              <div className="text-center py-2 rounded-md text-sm font-medium text-muted-foreground peer-checked:bg-background peer-checked:text-primary peer-checked:shadow-sm transition-all border border-transparent peer-checked:border-border">
                Entrada (+)
              </div>
            </label>
            <label className="flex-1 cursor-pointer">
              <input
                type="radio"
                name="type"
                value="exit"
                className="peer hidden"
              />
              <div className="text-center py-2 rounded-md text-sm font-medium text-muted-foreground peer-checked:bg-background peer-checked:text-destructive peer-checked:shadow-sm transition-all border border-transparent peer-checked:border-border">
                Saída (-)
              </div>
            </label>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-foreground mb-2 text-center">
              Quantidade
            </label>
            <div className="flex items-center justify-center gap-3">
              <input
                name="amount"
                type="number"
                step="0.01"
                autoFocus
                required
                placeholder="1"
                className="w-32 text-center text-2xl font-bold p-2 border-b-2 border-border focus:border-primary outline-none bg-transparent text-foreground"
              />
              <span className="text-muted-foreground font-medium">
                {product.unit}
              </span>
            </div>
          </div>

          <div className="mb-6 hidden has-[:checked]:block">
            <label className="flex items-center gap-3 p-3 border border-border bg-muted/50 rounded-lg cursor-pointer hover:bg-muted transition-colors">
              <input
                type="checkbox"
                name="isSale"
                className="w-5 h-5 text-primary rounded focus:ring-ring border-input bg-background"
              />
              <div>
                <span className="block font-medium text-foreground">
                  Registrar como Venda?
                </span>
              </div>
            </label>
            <input
              type="radio"
              name="type"
              value="exit"
              className="hidden peer"
            />
          </div>

          <Button type="submit" className="w-full py-3 text-lg">
            Confirmar
          </Button>
        </form>
      </div>
    </div>
  );
};

export default AdjustModal;
