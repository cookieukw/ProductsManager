export type Category =
  | "Nutrição"
  | "Medicamentos"
  | "Fertilizantes"
  | "Ferramentas"
  | "Sementes"
  | "Outros";

export type Unit =
  | "Unidade"
  | "Quilograma (kg)"
  | "Saco"
  | "Litro (L)"
  | "Mililitro (ml)"
  | "Metro (m)"
  | "Caixa"
  | "Tonelada"
  | "Fardo"
  | "Frasco"
  | "Arroba (@)"
  | "Pacote";

export interface Product {
  id?: number;
  name: string;
  barcode?: string;
  category: Category;
  quantity: number;
  unit: Unit;
  price: number;
}

export type HistoryType = "entry" | "exit" | "sale";

export interface HistoryRecord {
  id?: number;
  date: Date;
  type: HistoryType;
  productName: string;
  quantity: number;
  unit: string;
  value: number;
}

export interface Notification {
  message: string;
  type: "success" | "error";
}
