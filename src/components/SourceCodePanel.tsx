import React, { useState, useRef, useMemo } from "react";
import { Loader2, Sparkles, AlertTriangle, Code2, X, Terminal } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface SourceCodePanelProps {
  isExhuming: boolean;
  isDone: boolean;
  onExhumate: () => void;
}

// Generate 200 lines of messy PHP
const generateLegacyCode = () => {
  const parts = [
    `<?php\n// legacy_shop_cart_v4_final_FINAL.php\n// last updated: 2003-05-12 by Dave\n// DO NOT EDIT - SYSTEM FRAGILE\n\nerror_reporting(0);\nset_time_limit(0);\nini_set('magic_quotes_gpc', 'On');\n\n// global database connection\n$db_host = "localhost";\n$db_user = "root";\n$db_pass = "password123";\n$db_name = "production_db_v2";\n\n$conn = mysql_connect($db_host, $db_user, $db_pass);\nmysql_select_db($db_name, $conn);\n\n// user authentication check (vulnerable to SQLi)\n$user_id = $_GET['uid'];\n$session_id = $_COOKIE['PHPSESSID'];\n\n$auth_sql = "SELECT * FROM users WHERE id = $user_id AND session = '$session_id'";\n$auth_res = mysql_query($auth_sql, $conn);\nif (!$auth_res || mysql_num_rows($auth_res) == 0) {\n    echo "<html><head><title>Access Denied</title></head><body><h1>Forbidden</h1><p>You are not logged in.</p></body></html>";\n    exit;\n}\n\n$user = mysql_fetch_assoc($auth_res);\n$GLOBALS['USER_PROFILE'] = $user;\n\n// load cart items using global variable approach\n$cart_items = array();\n$cart_total = 0;\n\nfunction get_raw_cart() {\n    global $user_id, $conn, $cart_items;\n    $sql = "SELECT * FROM cart_items WHERE user_id = $user_id";\n    $result = mysql_query($sql, $conn);\n    while ($row = mysql_fetch_array($result)) {\n        $cart_items[] = $row;\n    }\n}\n\nget_raw_cart();\n\n// direct output mixed with logic\necho "<!-- START CART RENDER -->";\n?>`,
    `<html>\n<body bgcolor="#f0f0f0" text="#333333">\n<font face="Arial, Helvetica, sans-serif" size="4">\n<center><h1>Legacy Shopping Cart - Version 4.0.21</h1></center>\n</font>\n\n<table width="100%" border="1" cellpadding="5" cellspacing="0" bordercolor="#cccccc">\n    <tr bgcolor="#e0e0e0">\n        <td><b>Product ID</b></td>\n        <td><b>Description</b></td>\n        <td><b>Price</b></td>\n        <td><b>Qty</b></td>\n        <td><b>Subtotal</b></td>\n        <td><b>Action</b></td>\n    </tr>\n<?php\nforeach ($cart_items as $item) {\n    $pid = $item['product_id'];\n    $p_sql = "SELECT name, price, stock FROM products WHERE id = " . $pid;\n    $p_res = mysql_query($p_sql, $conn);\n    $product = mysql_fetch_assoc($p_res);\n    \n    $line_total = $product['price'] * $item['qty'];\n    $cart_total += $line_total;\n    \n    echo "<tr>";\n    echo "<td>" . $pid . "</td>";\n    echo "<td>" . $product['name'] . "</td>";\n    echo "<td>" . number_format($product['price'], 2) . "</td>";\n    echo "<td><input type='text' name='qty_" . $item['id'] . "' value='" . $item['qty'] . "' size='3'></td>";\n    echo "<td>" . number_format($line_total, 2) . "</td>";\n    echo "<td><a href='remove.php?id=" . $item['id'] . "'>[REMOVE]</a></td>";\n    echo "</tr>";\n}\n?>\n</table>\n\n<div align="right">\n    <br><b>TOTAL: $<?php echo number_format($cart_total, 2); ?></b><br>\n    <a href="checkout_old.php?t=<?php echo urlencode($cart_total); ?>"><img src="checkout_btn.gif" border="0"></a>\n</div>\n\n<?php\n// Legacy Logic: Handling Discounts via raw global access\nif (isset($_POST['apply_discount'])) {\n    $code = $_POST['discount_code'];\n    if ($code == "FREESHIP") {\n        $GLOBALS['shipping_cost'] = 0;\n    } else {\n        $disc_sql = "SELECT percent FROM coupons WHERE code = '$code'";\n        $disc_res = mysql_query($disc_sql, $conn);\n        if ($disc_res && mysql_num_rows($disc_res) > 0) {\n            $d_row = mysql_fetch_assoc($disc_res);\n            $cart_total = $cart_total * (1 - ($d_row['percent'] / 100));\n        }\n    }\n}\n?>`,
    `<?php\n// vvv DO NOT TOUCH BELOW vvv\n// THIS PART RENDERS THE FOOTER AND NAVIGATION\n// -----------------------------------------\n\nfunction render_legacy_nav() {\n    echo "<hr><center>";\n    echo "<a href='index.php'>Home</a> | ";\n    echo "<a href='products.php'>Products</a> | ";\n    echo "<a href='contact.php'>Help</a>";\n    echo "</center>";\n}\n\nrender_legacy_nav();\n\n/**\n * OLD ERROR HANDLER - REDIRECTS TO LOGS BINARY\n */\nfunction log_err($msg) {\n    $fp = fopen("/var/log/php_errors_legacy.log", "a");\n    fwrite($fp, date("Y-m-d H:i:s") . " - " . $msg . "\\n");\n    fclose($fp);\n}\n\n// Global Cleanup\nmysql_close($conn);\n?>\n</body>\n</html>`,
  ];
  
  const code = parts.join('\n\n');
  return code.split('\n');
};

const LEGACY_MOCK_DATA: Record<string, { type: 'vulnerability' | 'smell' | 'perf', message: string, lineRange: [number, number], modern: { go: string, react: string } }> = {
  "10-31": {
    type: 'vulnerability',
    lineRange: [10, 31],
    message: "CRITICAL: Direct SQL injection vulnerability found. Authentication logic uses raw $_GET data without sanitization. Suggesting migration to Supabase Auth or a protected REST/gRPC endpoint.",
    modern: {
      go: `// Modern Auth Handler
func (s *Server) Authenticate(ctx context.Context) (UserID, error) {
    session, err := s.auth.VerifySession(ctx)
    if err != nil {
        return "", status.Error(codes.Unauthenticated, "Invalid session")
    }
    return session.UserID, nil
}`,
      react: `// Protected Route Pattern
export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" />;
  return children;
}`
    }
  },
  "40-47": {
    type: 'smell',
    lineRange: [40, 47],
    message: "ARCHITECTURAL SMELL: Anti-pattern 'Global Dependency Infection' detected. Function get_raw_cart() modifies global state and relies on global connection, making tests impossible.",
    modern: {
      go: `// Repository Pattern
type CartRepo interface {
    GetByUserID(ctx context.Context, id uuid.UUID) ([]CartItem, error)
}

func (r *PostgresRepo) GetByUserID(ctx context.Context, id uuid.UUID) ([]CartItem, error) {
    return r.db.Queries.GetCartByUserID(ctx, id)
}`,
      react: `// Custom Hook Pattern
export function useCart() {
  const { data: cart, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: () => fetchCart()
  });
  return { cart, isLoading };
}`
    }
  },
  "72-88": {
    type: 'perf',
    lineRange: [72, 88],
    message: "PERFORMANCE ALERT: N+1 Query Problem in tight loop. Fetching product info for every single cart item individually. This will crash under high load.",
    modern: {
      go: `// Batch Fetch Logic
func (r *Repo) GetCart(userID uuid.UUID) ([]CartDetails, error) {
    // JOIN products and cart_items in one SQL statement
    return r.db.CartWithProducts(userID) 
}`,
      react: `// Selective Rendering
const CartList = ({ items }) => (
  <VirtualList 
    data={items} 
    renderItem={(item) => <CartItem key={item.id} {...item} />} 
  />
);`
    }
  }
};

const SourceCodePanel = ({ isExhuming, isDone, onExhumate }: SourceCodePanelProps) => {
  const lines = useMemo(() => generateLegacyCode(), []);
  const [hoveredLine, setHoveredLine] = useState<number | null>(null);
  const [selectedRange, setSelectedRange] = useState<[number, number] | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const [showModern, setShowModern] = useState(false);

  const getActiveInsight = () => {
    if (!selectedRange) return null;
    const key = `${selectedRange[0]}-${selectedRange[1]}`;
    return LEGACY_MOCK_DATA[key] || null;
  };

  const handleLineClick = (index: number) => {
    const range = Object.values(LEGACY_MOCK_DATA).find(
      d => index + 1 >= d.lineRange[0] && index + 1 <= d.lineRange[1]
    );
    if (range) {
      setSelectedRange(range.lineRange);
    } else {
      setSelectedRange(null);
    }
  };

  const handleAskAI = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setChatOpen(true);
    setIsTyping(true);
    setTimeout(() => setIsTyping(false), 800);
  };

  const executeRefactor = () => {
    setChatOpen(false);
    setShowModern(true);
    setSelectedRange([10, 31]);
  };

  const modernReactCode = `import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

export default function ExhumedCart() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCart = async () => {
      const { data, error } = await supabase
        .from('cart_items')
        .select('*, products(*)');
      if (!error) setItems(data);
      setLoading(false);
    };
    fetchCart();
  }, []);

  if (loading) return <div>Initializing...</div>;

  return (
    <div className="p-6 bg-black text-white font-mono">
       <h1>Modern_Cart_v1.0</h1>
       <table>
         <thead>
           <tr>
             <th>Product</th>
             <th>Qty</th>
             <th>Subtotal</th>
           </tr>
         </thead>
         <tbody>
           {items.map(item => (
             <tr key={item.id}>
                <td>{item.products.name}</td>
                <td>{item.qty}</td>
                <td>\${(item.products.price * item.qty).toFixed(2)}</td>
             </tr>
           ))}
         </tbody>
       </table>
    </div>
  );
}`;

  const renderLines = () => {
    if (showModern) {
        return (
            <div className="p-8 font-mono">
                <div className="flex items-center gap-3 mb-8 text-[#4ade80] border-b border-white/10 pb-4">
                    <Sparkles className="h-5 w-5" />
                    <span className="text-[12px] font-pixel uppercase tracking-widest">Exhumation_Successful</span>
                </div>
                <div className="bg-black/60 p-6 border border-white/10 rounded-lg">
                    <pre className="text-[12px] leading-relaxed text-white selection:bg-[#ff007f]/30">
                        <code>{modernReactCode}</code>
                    </pre>
                </div>
            </div>
        );
    }

    return (
        <div className="relative z-0">
          {lines.map((line, i) => {
            const lineNum = i + 1;
            const isSelected = selectedRange && lineNum >= selectedRange[0] && lineNum <= selectedRange[1];
            const isHovered = hoveredLine === i;
            
            return (
              <div 
                key={i} 
                className={cn(
                  "group flex items-start gap-4 px-2 transition-colors cursor-pointer",
                  isHovered && "bg-white/5",
                  isSelected && "bg-purple-100/10 border-l-2 border-[#ff007f]"
                )}
                onMouseEnter={() => setHoveredLine(i)}
                onMouseLeave={() => setHoveredLine(null)}
                onClick={() => handleLineClick(i)}
              >
                <span className={cn(
                  "w-8 select-none text-right flex-shrink-0 transition-colors font-mono",
                  isSelected ? "text-[#ff007f] font-bold" : "text-neutral-600 group-hover:text-neutral-400"
                )}>
                  {lineNum}
                </span>
                <code className={cn(
                  "whitespace-pre transition-colors font-mono",
                  isSelected ? "text-white font-semibold" : "text-neutral-400 group-hover:text-neutral-200"
                )}>
                  {line}
                </code>
              </div>
            );
          })}
        </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-[#111] relative border-r border-white/10">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-black/40 backdrop-blur sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded border border-white/20 bg-white/5 flex items-center justify-center hard-shadow-pink">
            <Terminal className="h-4 w-4 text-[#00d2ff]" />
          </div>
          <div className="flex flex-col">
            <h2 className="text-[11px] font-pixel text-white uppercase tracking-widest leading-none mb-1">Legacy_Nexus</h2>
            <span className="text-[9px] font-mono font-medium text-gray-500 uppercase tracking-widest">
                {showModern ? 'modern_cart.tsx' : 'legacy_shop_cart_v4.php'}
            </span>
          </div>
        </div>
        <div className="flex gap-4">
           {showModern && (
               <button 
                 onClick={() => setShowModern(false)}
                 className="px-4 py-2 text-[10px] font-mono font-bold uppercase tracking-widest rounded-md bg-white text-black hover:bg-[#ff007f] hover:text-white transition-all shadow-sm"
               >
                 View_Original
               </button>
           )}
           <button
             onClick={onExhumate}
             disabled={isExhuming || (isDone && !showModern)}
             className={cn(
               "px-5 py-2 text-[10px] font-mono font-bold uppercase tracking-widest rounded-md transition-all border-2 border-black hard-shadow-pink",
               (isDone && !showModern)
                 ? "bg-[#4ade80] text-black border-black cursor-default"
                 : isExhuming
                 ? "bg-neutral-800 text-neutral-400 cursor-wait animate-pulse"
                 : "bg-[#ff007f] text-black hover:bg-white"
             )}
           >
             {isExhuming ? (
               <span className="flex items-center gap-2">
                 <Loader2 className="h-3.5 w-3.5 animate-spin" />
                 SCANN_INIT
               </span>
             ) : isDone && !showModern ? (
               "Exhumed_Ready"
             ) : (
               "Exhumate_System"
             )}
           </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex min-h-0 bg-[#0a0a0a] relative">
         <div className="absolute inset-0 pointer-events-none z-10 opacity-30">
            <div className="w-full h-full scanlines" />
         </div>

        {/* Editor Area */}
        <div 
          ref={containerRef}
          className="flex-1 overflow-auto p-4 relative text-white font-mono text-[11px] leading-6 selection:bg-[#ff007f]/40 z-0"
          onMouseMove={(e) => {
            const rect = containerRef.current?.getBoundingClientRect();
            if (rect) {
               setMousePos({ x: e.clientX, y: e.clientY });
            }
          }}
        >
          {/* Scanning Effect Overlay */}
          {isExhuming && (
            <div className="absolute inset-x-0 top-0 bottom-0 pointer-events-none z-10 overflow-hidden">
                <div className="w-full h-[200px] bg-gradient-to-b from-transparent via-[#ff007f]/10 to-transparent animate-scan-line opacity-50" />
                <div className="w-full h-[1px] bg-[#ff007f]/40 animate-scan-line" />
            </div>
          )}

          {renderLines()}

          {/* Floating Ask AI Button */}
          <AnimatePresence>
            {hoveredLine !== null && !chatOpen && !showModern && !isExhuming && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 10 }}
                onMouseDown={handleAskAI}
                className="fixed z-[100] flex items-center gap-2 px-4 py-2 bg-[#ff007f] text-black border-2 border-black hard-shadow-pink font-pixel text-[8px] uppercase transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                style={{ top: mousePos.y - 40, left: mousePos.x + 10 }}
              >
                <Sparkles className="h-3 w-3" />
                Ask_AI
              </motion.button>
            )}
          </AnimatePresence>

          {/* AI Chat Popover */}
          <AnimatePresence>
            {chatOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="fixed z-[110] w-80 bg-white border-4 border-black p-6 shadow-[8px_8px_0px_#ff007f]"
                style={{ top: Math.min(mousePos.y, window.innerHeight - 380), left: Math.min(mousePos.x + 20, window.innerWidth - 350) }}
              >
                <div className="flex items-center justify-between mb-4 border-b-2 border-black pb-2">
                  <div className="flex items-center gap-2 text-black">
                    <Sparkles className="h-4 w-4 text-[#ff007f]" />
                    <span className="text-[10px] font-pixel uppercase tracking-widest text-black">Neural_Link</span>
                  </div>
                  <button onClick={() => setChatOpen(false)} className="text-gray-400 hover:text-black transition-colors">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="font-mono text-[11px] leading-relaxed text-black min-h-[100px]">
                  {isTyping ? (
                    <div className="flex gap-2 items-center mt-2 animate-pulse">
                      <div className="w-2 h-2 bg-black rounded-full" />
                      <div className="w-2 h-2 bg-black rounded-full" />
                      <div className="w-2 h-2 bg-black rounded-full" />
                    </div>
                  ) : (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                      <p>
                        <span className="bg-black text-[#eaff00] px-1 font-bold">WARNING:</span> Legacy health hazard. Raw database exposure detected on line {hoveredLine !== null ? hoveredLine + 1 : '??'}.
                      </p>
                      <p className="text-gray-600 italic">
                        "I can refactor this into a secure Supabase hook pattern. Shall we proceed?"
                      </p>
                    </motion.div>
                  )}
                </div>
                <div className="mt-6 flex flex-col gap-2">
                  <button 
                    onClick={executeRefactor}
                    className="w-full py-3 bg-black text-white hover:bg-[#ff007f] font-pixel text-[8px] uppercase transition-all hard-shadow-pink active:translate-y-1 active:shadow-none"
                  >
                    Execute_Refactor
                  </button>
                  <button 
                    onClick={() => setChatOpen(false)}
                    className="w-full py-2 bg-white text-black/40 hover:text-black font-mono text-[10px] uppercase font-bold"
                  >
                    IGNORE_RISK
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Context Insight Sidebar (Right) */}
        <AnimatePresence>
          {selectedRange && (
            <motion.div
              initial={{ x: "100%", opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="w-96 border-l border-white/10 bg-black shadow-2xl overflow-hidden flex flex-col z-20 absolute right-0 top-0 bottom-0"
            >
              <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5">
                <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-[#ff007f] animate-pulse" />
                    <span className="text-[10px] font-pixel font-bold text-white uppercase tracking-wider">Solution_Found</span>
                </div>
                <button onClick={() => setSelectedRange(null)} className="p-1 hover:bg-white/10 rounded transition-colors text-gray-500">
                    <X className="h-4 w-4" />
                </button>
              </div>
              
              <div className="flex-1 overflow-auto p-6 space-y-8 bg-black/60 backdrop-blur-md">
                 {(() => {
                   const insight = getActiveInsight();
                   if (!insight) return (
                       <div className="text-center py-20 text-gray-600 font-mono text-[10px] italic uppercase tracking-widest">
                           SELECT HIGHLIGHTED BLOCK<br/>TO SCAN SOLUTION
                       </div>
                   );

                   return (
                     <>
                        <div className="space-y-4">
                          <div className={cn(
                            "flex items-center gap-2 px-3 py-2 rounded text-[9px] font-pixel uppercase tracking-widest inline-flex border-2 border-black hard-shadow-pink",
                            insight.type === 'vulnerability' ? "bg-red-500 text-black" : 
                            insight.type === 'perf' ? "bg-amber-400 text-black" : 
                            "bg-[#00d2ff] text-black"
                          )}>
                            <AlertTriangle className="h-3 w-3" />
                            {insight.type}
                          </div>
                          <p className="text-[12px] text-gray-300 leading-relaxed font-mono bg-white/5 p-4 border border-white/10 italic">
                            {insight.message}
                          </p>
                        </div>

                        <div className="space-y-4 pt-4 border-t border-white/10">
                           <div className="flex items-center gap-2 text-white/40">
                              <Terminal className="h-3.5 w-3.5" />
                              <span className="text-[10px] font-pixel uppercase font-bold tracking-widest text-[#4ade80]">Modern_Go_Result</span>
                           </div>
                           <pre className="p-4 rounded-md bg-black border border-white/20 text-[10px] text-[#4ade80] overflow-auto shadow-inner">
                             <code>{insight.modern.go}</code>
                           </pre>

                           <div className="flex items-center gap-2 text-white/40 pt-4">
                              <Sparkles className="h-3.5 w-3.5 text-[#ff007f]" />
                              <span className="text-[10px] font-pixel uppercase font-bold tracking-widest text-[#00d2ff]">Modern_React_Result</span>
                           </div>
                           <pre className="p-4 rounded-md bg-black border border-white/20 text-[10px] text-[#00d2ff] overflow-auto shadow-inner">
                             <code>{insight.modern.react}</code>
                           </pre>
                        </div>
                     </>
                   );
                 })()}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default SourceCodePanel;
