"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import ProductCard from "./ProductCard";
import { supabase } from "../lib/supabase";
import { products as fallbackProducts } from "../data/products";

export default function ProductGrid() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProducts() {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('id, name, category, short_description, description, price, stock, image_url, gallery, is_best_seller')
          .neq('category', 'COUPON')
          .order('created_at', { ascending: false })
          .limit(150);

        if (!error && data && data.length > 0) {
          setProducts(data.map(p => ({
            ...p,
            image: p.image_url,
            shortDescription: p.short_description,
            isBestSeller: p.is_best_seller,
            price: typeof p.price === 'number'
              ? p.price.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
              : p.price
          })));
        } else {
          // Fallback to local products dataset
          setProducts(fallbackProducts);
        }
      } catch (err) {
        setProducts(fallbackProducts);
      }
      setLoading(false);
    }
    fetchProducts();
  }, []);

  const [isWholesale, setIsWholesale] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem('mflower_wholesale_session')) {
        setIsWholesale(true);
      }
    } catch(e) {}
  }, []);

  return (
    <section className="product-grid-section">
      <div className="container">
        <div className="creative-space-header">
          {isWholesale ? (
            <>
              <h2 className="creative-title" style={{ color: '#D47792' }}>WEB MAYORISTA</h2>
              <p className="creative-subtitle" style={{ color: '#000', fontSize: '1.1rem', fontWeight: '500' }}>
                Encontrá todo lo que buscas acá
              </p>
            </>
          ) : (
            <>
              <h2 className="creative-title">Tu espacio creativo empieza acá.</h2>
              <p className="creative-subtitle">
                En M•flower by Maria vas a encontrar papelería para organizar tus días, darle lugar a tus ideas y disfrutar cada página :)
              </p>
            </>
          )}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
            <div style={{ width: '48px', height: '48px', border: '4px solid var(--pastel-pink)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
          </div>
        ) : (
          <div className="grid-container">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>

      <style>{`
        .product-grid-section {
          padding: 5rem 1rem;
          background-color: var(--background);
        }
        .creative-space-header {
          text-align: center;
          max-width: 800px;
          margin: 0 auto 4rem auto;
        }
        .creative-title {
          font-family: var(--font-quicksand), sans-serif;
          font-size: 3.5rem;
          color: #D47792;
          margin-bottom: 1rem;
          font-weight: 700; /* Bold para destacar el titulo */
        }
        .creative-subtitle {
          font-family: var(--font-montserrat), sans-serif;
          font-size: 1.1rem;
          line-height: 1.6;
          color: #666;
        }
        .grid-container {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 2rem;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @media (max-width: 900px) {
          .grid-container {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        @media (max-width: 600px) {
          .grid-container {
            grid-template-columns: 1fr;
          }
          .creative-title {
            font-size: 2.2rem;
          }
          .creative-subtitle {
            font-size: 1rem;
          }
          .creative-space-header {
            margin-bottom: 2rem;
          }
        }
      `}</style>
    </section>
  );
}
