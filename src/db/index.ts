import Dexie, { type Table } from "dexie";
import type { Product, HistoryRecord } from "../types";

export class AgroManagerDB extends Dexie {
  products!: Table<Product>;
  history!: Table<HistoryRecord>;

  constructor() {
    super("AgroManagerDB");
    this.version(1).stores({
      products: "++id, name, barcode, category",
      history: "++id, date, type, productName",
    });
  }
}

export const db = new AgroManagerDB();
