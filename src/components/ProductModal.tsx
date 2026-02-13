import React, { useState, useEffect } from "react";
import { X, Camera } from "lucide-react";
import Button from "./ui/Button";
import type { Product } from "../types";

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (e: React.FormEvent<HTMLFormElement>) => void;
  product: Product | null;
  startScanFill: () => void;
  categories: string[];
  units: string[];
}

const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  onClose,
  onSave,
  product,
  startScanFill,
  categories,
  units,
}) => {
  const [priceDisplay, setPriceDisplay] = useState("");

  useEffect(() => {
    if (product) {
      setPriceDisplay(
        product.price
          ? product.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })
          : "0,00",
      );
    } else {
      setPriceDisplay("0,00");
    }
  }, [product]);

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, "");
    const numberValue = parseInt(value) / 100;
    setPriceDisplay(
      isNaN(numberValue)
        ? "0,00"
        : numberValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 }),
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-card w-full sm:rounded-xl rounded-t-2xl shadow-xl sm:max-w-lg max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom duration-300 sm:zoom-in-95 border border-border">
        <div className="sticky top-0 bg-card border-b border-border px-6 py-4 flex justify-between items-center z-10">
          <h2 className="text-lg font-bold text-foreground">
            {product?.id ? "Editar Produto" : "Novo Produto"}
          </h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground p-1"
          >
            <X size={24} />
          </button>
        </div>
        <form onSubmit={onSave} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">
              Código de Barras
            </label>
            <div className="flex gap-2">
              <input
                name="barcode"
                defaultValue={product?.barcode || ""}
                className="flex-1 px-4 py-3 sm:py-2 rounded-lg border border-input bg-background outline-none focus:ring-2 focus:ring-ring font-mono text-foreground"
                placeholder="Opcional"
              />
              <button
                type="button"
                onClick={startScanFill}
                className="px-3 bg-secondary text-secondary-foreground border border-border rounded-lg hover:bg-secondary/80"
                title="Ler com câmera"
              >
                <Camera size={20} />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">
              Nome
            </label>
            <input
              name="name"
              required
              defaultValue={product?.name || ""}
              className="w-full px-4 py-3 sm:py-2 rounded-lg border border-input bg-background outline-none focus:ring-2 focus:ring-ring text-foreground"
              placeholder="Ex: Ração"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Categoria
              </label>
              <select
                name="category"
                defaultValue={product?.category || categories[0]}
                className="w-full px-4 py-3 sm:py-2 rounded-lg border border-input bg-background outline-none focus:ring-2 focus:ring-ring text-foreground"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Unidade
              </label>
              <select
                name="unit"
                defaultValue={product?.unit || units[0]}
                className="w-full px-4 py-3 sm:py-2 rounded-lg border border-input bg-background outline-none focus:ring-2 focus:ring-ring text-foreground"
              >
                {units.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Qtd Inicial
              </label>
              <input
                name="quantity"
                type="number"
                step="0.01"
                required
                defaultValue={product?.quantity}
                className="w-full px-4 py-3 sm:py-2 rounded-lg border border-input bg-background outline-none focus:ring-2 focus:ring-ring text-foreground"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Preço (R$)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                  R$
                </span>
                <input
                  name="price"
                  type="text"
                  inputMode="numeric"
                  required
                  value={priceDisplay}
                  onChange={handlePriceChange}
                  className="w-full pl-10 pr-4 py-3 sm:py-2 rounded-lg border border-input bg-background outline-none focus:ring-2 focus:ring-ring font-medium text-foreground"
                  placeholder="0,00"
                />
              </div>
            </div>
          </div>
          <div className="pt-4 flex gap-3">
            <Button
              variant="secondary"
              type="button"
              onClick={onClose}
              className="flex-1 py-3"
            >
              Cancelar
            </Button>
            <Button type="submit" className="flex-1 py-3">
              Salvar
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductModal;
