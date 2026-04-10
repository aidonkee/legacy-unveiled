import { useState } from "react";
import { File, Folder, ChevronRight } from "lucide-react";

interface TargetWorkspaceProps {
  isActive: boolean;
}

const fileTree = [
  { type: "folder", name: "src/components", children: [
    { type: "file", name: "CartView.tsx" },
    { type: "file", name: "CartItem.tsx" },
    { type: "file", name: "CouponInput.tsx" },
    { type: "file", name: "TotalDisplay.tsx" },
  ]},
  { type: "folder", name: "src/api", children: [
    { type: "file", name: "cartService.ts" },
    { type: "file", name: "discountService.ts" },
  ]},
  { type: "folder", name: "src/hooks", children: [
    { type: "file", name: "useCart.ts" },
  ]},
  { type: "folder", name: "internal/models", children: [
    { type: "file", name: "cart_model.go" },
    { type: "file", name: "discount.go" },
  ]},
  { type: "folder", name: "internal/handlers", children: [
    { type: "file", name: "cart_handler.go" },
  ]},
];

const files: Record<string, { lang: string; code: string }> = {
  "CartView.tsx": {
    lang: "tsx",
    code: `import { useCart } from '@/hooks/useCart';
import { CartItem } from './CartItem';
import { CouponInput } from './CouponInput';
import { TotalDisplay } from './TotalDisplay';

interface CartViewProps {
  userId: string;
}

export const CartView = ({ userId }: CartViewProps) => {
  const { items, totals, isLoading, updateQty, 
          removeItem, applyCoupon } = useCart(userId);

  if (isLoading) return <CartSkeleton />;

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-bold">Your Cart</h1>
      
      <div className="divide-y divide-border">
        {items.map((item) => (
          <CartItem
            key={item.id}
            item={item}
            onUpdateQty={(qty) => updateQty(item.id, qty)}
            onRemove={() => removeItem(item.id)}
          />
        ))}
      </div>

      <CouponInput onApply={applyCoupon} />
      <TotalDisplay totals={totals} />
      
      <button className="w-full btn-primary">
        Proceed to Checkout
      </button>
    </div>
  );
};`,
  },
  "cart_model.go": {
    lang: "go",
    code: `package models

import (
\t"time"
\t"github.com/google/uuid"
)

type CartItem struct {
\tID        uuid.UUID \`json:"id" db:"id"\`
\tUserID    uuid.UUID \`json:"userId" db:"user_id"\`
\tProductID uuid.UUID \`json:"productId" db:"product_id"\`
\tQuantity  int       \`json:"quantity" db:"quantity"\`
\tPrice     float64   \`json:"price" db:"price"\`
\tAddedAt   time.Time \`json:"addedAt" db:"added_date"\`
}

type CartTotals struct {
\tSubtotal float64 \`json:"subtotal"\`
\tShipping float64 \`json:"shipping"\`
\tTax      float64 \`json:"tax"\`
\tTotal    float64 \`json:"total"\`
}

func (c *CartItem) LineTotal() float64 {
\ttotal := c.Price * float64(c.Quantity)
\tswitch {
\tcase c.Quantity > 50:
\t\ttotal *= 0.855 // 5% + 10% bulk
\tcase c.Quantity > 10:
\t\ttotal *= 0.95  // 5% bulk
\t}
\treturn total
}

func CalculateTotals(items []CartItem, discount float64) CartTotals {
\tvar subtotal float64
\tfor _, item := range items {
\t\tsubtotal += item.LineTotal()
\t}
\tsubtotal *= (1 - discount)

\tshipping := determineShipping(subtotal)
\ttax := subtotal * TaxRate

\treturn CartTotals{
\t\tSubtotal: subtotal,
\t\tShipping: shipping,
\t\tTax:      tax,
\t\tTotal:    subtotal + shipping + tax,
\t}
}`,
  },
  "cartService.ts": {
    lang: "ts",
    code: `import { api } from '@/lib/api';
import type { CartItem, CartTotals } from '@/types/cart';

export const cartService = {
  async getCart(userId: string): Promise<CartItem[]> {
    const { data } = await api.get(\`/cart/\${userId}\`);
    return data;
  },

  async addItem(userId: string, productId: string, qty: number) {
    return api.post('/cart/items', { userId, productId, qty });
  },

  async updateQuantity(itemId: string, quantity: number) {
    return api.patch(\`/cart/items/\${itemId}\`, { quantity });
  },

  async removeItem(itemId: string) {
    return api.delete(\`/cart/items/\${itemId}\`);
  },

  async applyCoupon(code: string): Promise<{ discount: number }> {
    const { data } = await api.post('/cart/coupon', { code });
    return data;
  },

  async getTotals(userId: string): Promise<CartTotals> {
    const { data } = await api.get(\`/cart/\${userId}/totals\`);
    return data;
  },
};`,
  },
};

const TargetWorkspace = ({ isActive }: TargetWorkspaceProps) => {
  const [selectedFile, setSelectedFile] = useState("CartView.tsx");

  if (!isActive) {
    return (
      <div className="flex items-center justify-center h-full bg-white">
        <span className="text-sm font-mono text-muted-foreground">
          Generated files will appear here...
        </span>
      </div>
    );
  }

  const currentFile = files[selectedFile];

  return (
    <div className="flex h-full animate-fade-in bg-white">
      {/* File tree */}
      <div className="w-44 border-r border-border overflow-auto py-3 shrink-0 bg-white">
        {fileTree.map((folder) => (
          <div key={folder.name} className="mb-2">
            <div className="flex items-center gap-1.5 px-3 py-1 text-black">
              <ChevronRight className="h-3 w-3 text-neutral-400" />
              <Folder className="h-3.5 w-3.5 text-primary" />
              <span className="text-[11px] font-mono font-bold truncate">{folder.name}</span>
            </div>
            {"children" in folder && folder.children?.map((file) => (
              <button
                key={file.name}
                onClick={() => setSelectedFile(file.name)}
                className={`flex items-center gap-2 pl-8 pr-3 py-1 w-full text-left transition-colors ${
                  selectedFile === file.name
                    ? "bg-secondary text-primary font-bold"
                    : "text-neutral-500 hover:text-black hover:bg-secondary/50"
                }`}
              >
                <File className="h-3.5 w-3.5 shrink-0" />
                <span className="text-[11px] font-mono truncate">{file.name}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      {/* File viewer */}
      <div className="flex-1 overflow-auto p-4 bg-white selection:bg-purple-200">
        <div className="text-[12px] font-mono font-bold text-black mb-3 pb-2 border-b border-border">
          {selectedFile}
        </div>
        <pre className="text-[11px] font-mono leading-relaxed text-black">
          <code>{currentFile?.code || "// Select a file"}</code>
        </pre>
      </div>
    </div>
  );
};

export default TargetWorkspace;
