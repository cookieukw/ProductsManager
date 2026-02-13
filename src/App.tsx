import React, { useState, useEffect, useRef } from "react";
import {
  Package,
  Plus,
  Search,
  Download,
  Upload,
  Trash2,
  Edit,
  ArrowRightLeft,
  TrendingUp,
  History,
  ScanBarcode,
  Database,
  Sun,
  Moon,
} from "lucide-react";

import { db } from "./db";
import { formatMoney } from "./utils/format";
import type {
  Product,
  HistoryRecord,
  Notification,
  Category,
  Unit,
} from "./types";

import Card from "./components/ui/Card";
import Button from "./components/ui/Button";
import BarcodeScanner from "./components/BarcodeScanner";
import ProductModal from "./components/ProductModal";
import AdjustModal from "./components/AdjustModal";

import { useTheme } from "./hooks/useTheme";

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [products, setProducts] = useState<Product[]>([]);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [activeTab, setActiveTab] = useState("products");
  const [loading, setLoading] = useState(true);

  // Estados de Modal e UI
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannerMode, setScannerMode] = useState<"search" | "fill" | null>(
    null,
  );
  const [notification, setNotification] = useState<Notification | null>(null);

  const [currentProduct, setCurrentProduct] = useState<Product | null>(null);
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("Todos");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categories = [
    "Nutrição",
    "Medicamentos",
    "Fertilizantes",
    "Ferramentas",
    "Sementes",
    "Outros",
  ];
  const units = [
    "Unidade",
    "Quilograma (kg)",
    "Saco",
    "Litro (L)",
    "Mililitro (ml)",
    "Metro (m)",
    "Caixa",
    "Tonelada",
    "Fardo",
    "Frasco",
    "Arroba (@)",
    "Pacote",
  ];

  // --- FUNÇÕES DE BANCO DE DADOS ---

  // Carregar dados
  const loadData = async () => {
    try {
      const allProducts = await db.products.toArray();
      const allHistory = await db.history.reverse().limit(50).toArray(); // Pegar últimos 50
      setProducts(allProducts);
      setHistory(allHistory);
    } catch (err) {
      console.error("Erro ao carregar DB:", err);
    } finally {
      setLoading(false);
    }
  };

  // Migração de LocalStorage para Dexie (Executa uma vez)
  useEffect(() => {
    const migrateData = async () => {
      const localProd = localStorage.getItem("agro_products");
      const localHist = localStorage.getItem("agro_history");

      if (localProd) {
        try {
          const parsedProd = JSON.parse(localProd);
          if (parsedProd.length > 0) {
            await db.products.bulkPut(parsedProd); // bulkPut atualiza se ID existir ou cria
            showNotification(
              "Dados migrados do LocalStorage para o Banco de Dados!",
              "success",
            );
          }
          localStorage.removeItem("agro_products"); // Limpar após migrar
        } catch (e) {
          console.error("Erro migração produtos", e);
        }
      }

      if (localHist) {
        try {
          const parsedHist = JSON.parse(localHist);
          if (parsedHist.length > 0) {
            // Ajustar datas que eram strings
            const formattedHist = parsedHist.map((h: any) => ({
              ...h,
              date: new Date(h.date),
            }));
            await db.history.bulkPut(formattedHist);
          }
          localStorage.removeItem("agro_history");
        } catch (e) {
          console.error("Erro migração histórico", e);
        }
      }

      loadData();
    };

    migrateData();
  }, []);

  const showNotification = (
    message: string,
    type: "success" | "error" = "success",
  ) => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Cálculos
  const totalStockValue = products.reduce(
    (acc, curr) => acc + curr.price * curr.quantity,
    0,
  );
  const lowStockItems = products.filter((p) => p.quantity < 10).length;

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.barcode && product.barcode.includes(searchTerm));
    const matchesCategory =
      filterCategory === "Todos" || product.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  // --- HANDLERS ---

  const openEditModal = (product: Product) => {
    setCurrentProduct(product);
    setIsModalOpen(true);
  };

  const openNewModal = (prefilledBarcode = "") => {
    setCurrentProduct(
      prefilledBarcode ? ({ barcode: prefilledBarcode } as Product) : null,
    );
    setIsModalOpen(true);
  };

  // Scanner Logic
  const handleScanDetected = async (code: string) => {
    setIsScannerOpen(false);

    if (scannerMode === "search") {
      // Busca no Dexie pelo índice 'barcode'
      const found = await db.products.where("barcode").equals(code).first();

      if (found) {
        handleOpenAdjust(found);
        showNotification("Produto encontrado!");
      } else {
        if (window.confirm(`Código ${code} não cadastrado. Cadastrar agora?`)) {
          openNewModal(code);
        }
      }
    } else if (scannerMode === "fill") {
      // Preencher formulário
      setCurrentProduct((prev) => ({ ...prev!, barcode: code }));
      setIsModalOpen(true);
      showNotification("Código capturado!");
    }
    setScannerMode(null);
  };

  const startScanSearch = () => {
    setScannerMode("search");
    setIsScannerOpen(true);
  };
  const startScanFill = () => {
    setIsModalOpen(false);
    setScannerMode("fill");
    setIsScannerOpen(true);
  };

  // CRUD Produtos
  const handleSaveProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const rawPrice = parseFloat(
      (formData.get("price") as string).replace(/\./g, "").replace(",", "."),
    );

    const productData: Product = {
      name: formData.get("name") as string,
      barcode: formData.get("barcode") as string,
      category: formData.get("category") as Category,
      quantity: parseFloat(formData.get("quantity") as string),
      unit: formData.get("unit") as Unit,
      price: isNaN(rawPrice) ? 0 : rawPrice,
    };

    try {
      if (currentProduct && currentProduct.id) {
        // Update
        await db.products.update(currentProduct.id, productData);
        showNotification("Produto atualizado!");
      } else {
        // Create
        // Verificar duplicidade de barcode apenas se não for vazio
        if (productData.barcode) {
          const exists = await db.products
            .where("barcode")
            .equals(productData.barcode)
            .count();
          if (exists > 0) {
            alert("Código de barras já existe!");
            return;
          }
        }

        await db.products.add(productData);

        // Adicionar histórico inicial
        await db.history.add({
          type: "entry",
          productName: productData.name,
          quantity: productData.quantity,
          unit: productData.unit,
          value: productData.quantity * productData.price,
          date: new Date(),
        });
        showNotification("Produto salvo!");
      }
      setIsModalOpen(false);
      setCurrentProduct(null);
      loadData(); // Recarregar lista
    } catch (err) {
      console.error(err);
      showNotification("Erro ao salvar.", "error");
    }
  };

  const handleDelete = async (id?: number) => {
    if (!id) return;
    if (window.confirm("Excluir item permanentemente?")) {
      await db.products.delete(id);
      loadData();
      showNotification("Produto removido.", "error");
    }
  };

  const handleResetData = async () => {
    if (window.confirm("ATENÇÃO: Apagar TODOS os dados do banco de dados?")) {
      await db.products.clear();
      await db.history.clear();
      loadData();
      showNotification("Banco de dados limpo.", "error");
    }
  };

  // Ajuste de Estoque
  const handleOpenAdjust = (product: Product) => {
    setAdjustProduct(product);
    setIsAdjustModalOpen(true);
  };

  const handleSaveAdjustment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const type = formData.get("type") as "entry" | "exit";
    const amount = parseFloat(formData.get("amount") as string);
    const isSale = formData.get("isSale") === "on";

    if (!amount || amount <= 0) return;

    try {
      if (!adjustProduct?.id) return;
      const product = await db.products.get(adjustProduct.id);
      if (product) {
        const newQuantity =
          type === "entry"
            ? product.quantity + amount
            : product.quantity - amount;

        await db.products.update(product.id, {
          quantity: Math.max(0, newQuantity),
        });

        await db.history.add({
          type: type === "exit" && isSale ? "sale" : type,
          productName: product.name,
          quantity: amount,
          unit: product.unit,
          value: amount * product.price,
          date: new Date(),
        });

        showNotification("Estoque ajustado!");
        setIsAdjustModalOpen(false);
        setAdjustProduct(null);
        loadData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Import/Export
  const exportCSV = () => {
    const headers = [
      "ID,Nome,Categoria,Quantidade,Unidade,Preço,Total,Barcode",
    ];
    const rows = products.map(
      (p) =>
        `${p.id},"${p.name}",${p.category},${p.quantity},"${p.unit}",${p.price.toFixed(2)},${(p.quantity * p.price).toFixed(2)},"${p.barcode || ""}"`,
    );
    const csvContent =
      "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csvContent);
    link.download = `backup_agro_${new Date().toLocaleDateString()}.csv`;
    link.click();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const content = event.target?.result as string;
        const lines = content.split("\n");
        const newProducts: Product[] = [];
        for (let i = 1; i < lines.length; i++) {
          if (!lines[i].trim()) continue;
          const cols = lines[i].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
          if (cols.length >= 6) {
            newProducts.push({
              name: cols[1].replace(/"/g, ""),
              category: (cols[2] || "Outros") as Category,
              quantity: parseFloat(cols[3]) || 0,
              unit: (cols[4].replace(/"/g, "") || "un") as Unit,
              price: parseFloat(cols[5]) || 0,
              barcode: cols[7] ? cols[7].replace(/"/g, "").trim() : "",
            });
          }
        }
        await db.products.bulkAdd(newProducts);
        loadData();
        showNotification(`${newProducts.length} itens importados!`);
      } catch (err) {
        showNotification("Erro na importação.", "error");
      }
    };
    reader.readAsText(file);
    if (e.target) e.target.value = "";
  };

  // --- RENDER ---

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">
        Carregando Banco de Dados...
      </div>
    );

  return (
    <div className="min-h-screen bg-background text-foreground font-sans pb-20 sm:pb-10 transition-colors duration-300">
      {/* SCANNER */}
      {isScannerOpen && (
        <BarcodeScanner
          onDetected={handleScanDetected}
          onClose={() => {
            setIsScannerOpen(false);
            if (scannerMode === "fill") setIsModalOpen(true);
          }}
        />
      )}

      {notification && (
        <div
          className={`fixed top-4 right-4 left-4 sm:left-auto z-[80] px-6 py-3 rounded-lg shadow-lg text-white font-medium text-center animate-bounce-in ${
            notification.type === "error"
              ? "bg-destructive text-destructive-foreground"
              : "bg-primary text-primary-foreground"
          }`}
        >
          {notification.message}
        </div>
      )}

      {/* Header */}
      <header className="bg-background border-b border-border sticky top-0 z-30 shadow-sm transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
          <div className="flex items-center gap-2 flex-1">
            <div className="bg-primary/10 p-2 rounded-lg shrink-0">
              <Database className="text-primary" size={24} />
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-foreground">
              AgroManager{" "}
              <span className="text-xs text-muted-foreground font-normal border border-border px-2 py-0.5 rounded-full ml-1">
                Dexie DB
              </span>
            </h1>
          </div>

          <div className="hidden sm:flex gap-4 justify-center">
            <button
              onClick={() => setActiveTab("products")}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${activeTab === "products" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              Produtos
            </button>
            <button
              onClick={() => setActiveTab("reports")}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${activeTab === "reports" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              Relatórios
            </button>
          </div>

          <div className="flex gap-2 flex-1 justify-end">
            {activeTab === "products" && (
              <>
                <button
                  onClick={toggleTheme}
                  className="p-2 rounded-lg hover:bg-accent text-muted-foreground"
                  title={
                    theme === "dark" ? "Mudar para Claro" : "Mudar para Escuro"
                  }
                >
                  {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
                </button>
                <input
                  type="file"
                  accept=".csv"
                  ref={fileInputRef}
                  className="hidden"
                  onChange={handleImport}
                />
                <Button
                  variant="secondary"
                  icon={Upload}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <span className="hidden sm:inline">Importar</span>
                </Button>
                <Button variant="secondary" icon={Download} onClick={exportCSV}>
                  <span className="hidden sm:inline">Exportar</span>
                </Button>
                <Button onClick={() => openNewModal()} icon={Plus}>
                  <span className="hidden sm:inline">Novo</span>
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="sm:hidden flex border-t border-border">
          <button
            onClick={() => setActiveTab("products")}
            className={`flex-1 py-3 text-sm font-medium text-center border-b-2 transition-colors ${activeTab === "products" ? "border-primary text-primary bg-primary/10" : "border-transparent text-muted-foreground"}`}
          >
            Estoque
          </button>
          <button
            onClick={() => setActiveTab("reports")}
            className={`flex-1 py-3 text-sm font-medium text-center border-b-2 transition-colors ${activeTab === "reports" ? "border-primary text-primary bg-primary/10" : "border-transparent text-muted-foreground"}`}
          >
            Relatórios
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === "products" ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              <Card className="p-4 border-l-4 border-l-primary col-span-2 sm:col-span-1">
                <p className="text-xs font-medium text-muted-foreground uppercase">
                  Valor Total
                </p>
                <h3 className="text-xl font-bold text-foreground">
                  {formatMoney(totalStockValue)}
                </h3>
              </Card>
              <Card className="p-4 border-l-4 border-l-orange-500 col-span-2 sm:col-span-1">
                <p className="text-xs font-medium text-muted-foreground uppercase">
                  Estoque Baixo
                </p>
                <h3 className="text-xl font-bold text-foreground">
                  {lowStockItems} itens
                </h3>
              </Card>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="flex gap-2 flex-1">
                <div className="relative flex-1">
                  <Search
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    size={20}
                  />
                  <input
                    type="text"
                    placeholder="Buscar nome ou código..."
                    className="w-full pl-10 pr-4 py-3 sm:py-2 rounded-lg border border-input bg-background focus:ring-2 focus:ring-ring outline-none"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <button
                  onClick={startScanSearch}
                  className="bg-primary text-primary-foreground p-3 sm:py-2 rounded-lg hover:opacity-90 flex items-center justify-center shrink-0"
                  title="Ler Código de Barras"
                >
                  <ScanBarcode size={20} />
                </button>
              </div>

              <select
                className="px-4 py-3 sm:py-2 rounded-lg border border-input bg-background"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="Todos">Todas Categorias</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block">
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-muted/50 border-b border-border">
                        <th className="px-6 py-4 text-sm font-semibold text-muted-foreground">
                          Produto
                        </th>
                        <th className="px-6 py-4 text-sm font-semibold text-muted-foreground">
                          Qtd.
                        </th>
                        <th className="px-6 py-4 text-sm font-semibold text-muted-foreground">
                          Preço
                        </th>
                        <th className="px-6 py-4 text-sm font-semibold text-muted-foreground">
                          Total
                        </th>
                        <th className="px-6 py-4 text-sm font-semibold text-muted-foreground text-right">
                          Ações
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredProducts.map((product) => (
                        <tr key={product.id} className="hover:bg-muted/50">
                          <td className="px-6 py-4">
                            <div className="font-medium text-foreground">
                              {product.name}
                            </div>
                            <div className="flex gap-2 mt-1">
                              <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded border border-border">
                                {product.category}
                              </span>
                              {product.barcode && (
                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                  <ScanBarcode size={10} /> {product.barcode}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 font-medium text-foreground">
                            {product.quantity}{" "}
                            <span className="text-muted-foreground font-normal">
                              {product.unit}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-muted-foreground">
                            {formatMoney(product.price)}
                          </td>
                          <td className="px-6 py-4 text-primary font-medium">
                            {formatMoney(product.quantity * product.price)}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => handleOpenAdjust(product)}
                                className="p-2 hover:bg-accent text-muted-foreground hover:text-foreground rounded-lg"
                                title="Ajustar Estoque"
                              >
                                <ArrowRightLeft size={18} />
                              </button>
                              <button
                                onClick={() => openEditModal(product)}
                                className="p-2 hover:bg-accent text-muted-foreground hover:text-foreground rounded-lg"
                              >
                                <Edit size={18} />
                              </button>
                              <button
                                onClick={() => handleDelete(product.id)}
                                className="p-2 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded-lg"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-card p-4 rounded-xl shadow-sm border border-border"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1 pr-2">
                      <h3 className="font-bold text-foreground text-lg">
                        {product.name}
                      </h3>
                      <div className="flex flex-wrap gap-2 mt-1">
                        <span className="inline-block px-2 py-0.5 bg-muted text-muted-foreground text-xs rounded-md border border-border">
                          {product.category}
                        </span>
                        {product.barcode && (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <ScanBarcode size={12} /> {product.barcode}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-primary">
                        {formatMoney(product.quantity * product.price)}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-between items-center mt-4 pt-3 border-t border-border">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>Estoque:</span>
                      <strong className="text-foreground text-base">
                        {product.quantity} {product.unit}
                      </strong>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleOpenAdjust(product)}
                        className="flex items-center gap-1 px-3 py-2 bg-accent text-accent-foreground rounded-lg text-sm font-medium active:bg-accent/80"
                      >
                        <ArrowRightLeft size={16} />
                      </button>
                      <button
                        onClick={() => openEditModal(product)}
                        className="p-2 bg-muted text-muted-foreground rounded-lg border border-border hover:bg-secondary"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(product.id)}
                        className="p-2 bg-muted text-muted-foreground rounded-lg border border-border hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {filteredProducts.length === 0 && (
                <div className="text-center py-10 bg-card rounded-xl border border-dashed border-border">
                  <Package
                    className="mx-auto text-muted-foreground mb-2"
                    size={40}
                  />
                  <p className="text-muted-foreground">
                    Nenhum produto encontrado
                  </p>
                  {searchTerm && (
                    <Button
                      onClick={() => openNewModal(searchTerm)}
                      variant="ghost"
                      className="mt-2 text-primary"
                    >
                      Cadastrar "{searchTerm}"?
                    </Button>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="animate-in fade-in duration-300">
            <div className="p-6 bg-card rounded-xl shadow-sm border border-border mb-6">
              <h3 className="font-bold text-lg text-foreground mb-4 flex items-center gap-2">
                <TrendingUp className="text-primary" /> Vendas Recentes
              </h3>
              <div className="space-y-3 text-sm text-muted-foreground">
                {history.filter((h) => h.type === "sale").length > 0
                  ? "Consulte a lista abaixo."
                  : "Nenhuma venda registrada."}
              </div>
            </div>

            <Card className="overflow-hidden">
              <div className="p-4 border-b border-border bg-muted/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History size={18} className="text-muted-foreground" />
                  <h3 className="font-semibold text-foreground">
                    Histórico Completo
                  </h3>
                </div>
                <button
                  onClick={handleResetData}
                  className="text-xs text-destructive hover:text-destructive/80 underline"
                >
                  Limpar DB
                </button>
              </div>
              <div className="divide-y divide-border max-h-96 overflow-y-auto">
                {history.map((record, idx) => (
                  <div
                    key={idx}
                    className="p-4 flex items-center justify-between hover:bg-muted/50"
                  >
                    <div>
                      <p className="font-medium text-foreground">
                        {record.productName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {record.date ? record.date.toLocaleDateString() : "-"}{" "}
                        {record.date ? record.date.toLocaleTimeString() : ""}
                      </p>
                    </div>
                    <div
                      className={`font-bold ${record.type === "entry" ? "text-blue-600" : record.type === "sale" ? "text-primary" : "text-orange-600"}`}
                    >
                      {record.type === "entry" ? "+" : "-"}
                      {record.quantity}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </main>

      {/* MODAL EDITAR/NOVO */}
      <ProductModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveProduct}
        product={currentProduct}
        startScanFill={startScanFill}
        categories={categories}
        units={units}
      />

      {/* MODAL AJUSTE */}
      <AdjustModal
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
        onSave={handleSaveAdjustment}
        product={adjustProduct}
      />
    </div>
  );
}
