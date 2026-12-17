"use client";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import ProductCard from "../../components/ProductCard";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { getCachedCategories } from "../../lib/categoriesCache";
import { products as fallbackProducts, defaultCategories } from "../../data/products";

function ProductosContent() {
    const searchParams = useSearchParams();
    const query = searchParams.get('q') || "";
    const categoria = searchParams.get('categoria') || "";

    const [allProducts, setAllProducts] = useState([]);
    const [dbCategories, setDbCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState('single'); // 'single' = 1 columna, 'grid' = 2 columnas

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            try {
                const [productsRes, cachedCats] = await Promise.all([
                    supabase
                        .from('products')
                        .select('id, name, category, short_description, description, price, stock, image_url, gallery, is_best_seller')
                        .neq('category', 'COUPON')
                        .order('created_at', { ascending: false })
                        .limit(150),
                    getCachedCategories()
                ]);
                
                if (cachedCats && cachedCats.length > 0) {
                    setDbCategories(cachedCats);
                } else {
                    setDbCategories(defaultCategories);
                }

                if (!productsRes.error && productsRes.data && productsRes.data.length > 0) {
                    // Mapping Supabase schema to component expectations and formatting prices
                    const formatted = productsRes.data.map(p => {
                        let formattedPrice = p.price;
                        if (typeof p.price === 'number') {
                            formattedPrice = p.price.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
                        } else if (typeof p.price === 'string' && !p.price.includes('.')) {
                            const parsed = parseFloat(p.price);
                            if (!isNaN(parsed)) {
                                formattedPrice = parsed.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
                            }
                        }
                        return {
                            ...p,
                            image: p.image_url,
                            shortDescription: p.short_description,
                            isBestSeller: p.is_best_seller,
                            price: formattedPrice
                        };
                    });
                    setAllProducts(formatted);
                } else {
                    setAllProducts(fallbackProducts);
                }
            } catch (err) {
                console.error("Error fetching data, using fallback:", err);
                setDbCategories(defaultCategories);
                setAllProducts(fallbackProducts);
            }
            setLoading(false);
        }
        fetchData();
    }, []);

    // Helper to normalize category comparison safely
    const getSlug = (cat) => {
        if (!cat) return "";
        return cat
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "") // Remove accents
            .replace(/[^a-z0-9]+/g, "-")    // Replace spaces/non-alphanumeric with hyphens
            .replace(/^-+|-+$/g, "");        // Trim hyphens
    };

    // Helper to format human-readable category title
    const getCategoryTitle = (catSlug) => {
        if (!catSlug) return "Todos Nuestros Productos";
        switch (catSlug.toLowerCase()) {
            case 'cuadernos-a4': return "Cuadernos A4 Sistema de discos 📓";
            case 'agendas-2027': return "Agendas 2027";
            case 'cuadernos-a5': return "Cuadernos A5 Sistema de discos 📓";
            case 'libretas-a5': return "Libretas A5";
            case 'cuadernos-para-colorear': return "Cuadernos para colorear";
            case 'marcadores-acrilicos': return "Marcadores acrílicos";
            case 'productos-digitales': return "Productos digitales";
            case 'planners': return "Planners";
            case 'ficheros-n-3': return "Ficheros N° 3";
            case 'block-de-papeles-a5': return "Block de papeles A5";
            case 'block-de-hojas': return "Block de hojas";
            case 'set-separadores': return "Set de separadores";
            case 'set-de-separadores-de-materias': return "Set de separadores de materias";
            case 'stickers-varios': return "Stickers & Varios";
            case 'capsula-argentina': return "Cápsula Argentina";
            case 'sets-dia-del-maestro': return "Sets Día del Maestro";
            case 'para-sumar-a-tu-carrito':
            case 'articulos-para-sumar-a-tu-carrito':
            case 'articulos-de-libreria-para-llevar': return "Para sumar a tu carrito";
            case 'repuestos': return "Repuestos";
            default: 
                return catSlug
                    .split('-')
                    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                    .join(' ');
        }
    };

    // Helper to display category description
    const getCategoryDescription = (catSlug) => {
        if (!catSlug) return "Explorá nuestra colección completa y encontrá lo que necesitás para tu espacio creativo.";
        switch (catSlug.toLowerCase()) {
            case 'cuadernos-para-colorear': return "Descubrí la magia de colorear con nuestros cuadernos de Disney con misterio hoja por hoja, papel de 120 gr y sistema de discos.";
            case 'agendas-2027': return "Organizá tu 2027 con estilo y diseño exclusivo. Agendas pensadas para acompañarte todos los días.";
            case 'marcadores-acrilicos': return "Marcadores acrílicos al agua que NO traspasan las hojas. Ideales para pintar y darle vida a tus cuadernos de Disney, hacer lettering y crear sin límites.";
            case 'productos-digitales': return "Diseños y archivos digitales descargables para imprimir, organizar y crear a tu ritmo.";
            case 'cuadernos-a4': return "Nuestros cuadernos de tamaño A4 con el exclusivo sistema de discos inteligente.";
            case 'cuadernos-a5': return "Nuestros cuadernos A5 con sistema de discos para llevar tus ideas a todas partes.";
            case 'libretas-a5': return "Nuestras libretas prácticas de tamaño A5, ideales para llevar con vos.";
            case 'planners': return "Organizá tu año con nuestros planificadores semanales y mensuales perpetuos.";
            case 'ficheros-n-3': return "Organizá tus fichas de estudio o notas rápidas con nuestro sistema inteligente.";
            case 'block-de-papeles-a5': return "Papeles A5 coleccionables para tus creaciones y anotaciones.";
            case 'block-de-hojas': return "Blocks de notas y listas de tareas para organizar tu día con estilo.";
            case 'set-separadores': return "Organizá y dale vida a tus materias con nuestros separadores resistentes.";
            case 'set-de-separadores-de-materias': return "Organizá y dale vida a tus materias con nuestros separadores resistentes.";
            case 'stickers-varios': return "Separadores, stickers troquelados y complementos para personalizar tus cuadernos.";
            case 'capsula-argentina': return "Edición especial y limitada inspirada en nuestra cultura nacional.";
            case 'sets-dia-del-maestro': return "Encontrá los mejores sets de regalo y papelería especial para celebrar el Día del Maestro.";
            case 'para-sumar-a-tu-carrito':
            case 'articulos-para-sumar-a-tu-carrito':
            case 'articulos-de-libreria-para-llevar': return "Los elegidos de librería que no te pueden faltar para llenar tu cartuchera y tu escritorio de ternura y color.";
            case 'repuestos': return "Todos los repuestos de hojas rayadas, lisas, cuadriculadas y punteadas que necesitás.";
            default: return `Explorá todos los productos en la categoría ${getCategoryTitle(catSlug)}.`;
        }
    };

    const filteredProducts = allProducts.filter(p => {
        if (categoria) {
            // Find the category in DB that matches the slug
            const matchedCategory = dbCategories.find(c => c.slug === categoria);
            
            if (matchedCategory) {
                // A product belongs to the category if its category string exactly matches the DB category name
                // OR if the product's category slug matches the DB category slug (handles legacy products like 'Cuadernos A5')
                const isExactMatch = p.category === matchedCategory.name;
                const isSlugMatch = getSlug(p.category) === matchedCategory.slug;
                
                if (!isExactMatch && !isSlugMatch) return false;
            } else {
                // Fallback for old/hardcoded categories if they don't exist in DB
                if (getSlug(p.category) !== getSlug(categoria)) return false;
            }
        }
        
        if (!query) return true;
        const lowerQ = query.toLowerCase();
        return (
            p.name.toLowerCase().includes(lowerQ) ||
            (p.description && p.description.toLowerCase().includes(lowerQ)) ||
            (p.shortDescription && p.shortDescription.toLowerCase().includes(lowerQ))
        );
    });

    const [isWholesale, setIsWholesale] = useState(false);
    const [wholesaleName, setWholesaleName] = useState('');

    useEffect(() => {
        try {
            const wholesaleSession = localStorage.getItem('mflower_wholesale_session');
            if (wholesaleSession) {
                setIsWholesale(true);
                const parsed = JSON.parse(wholesaleSession);
                if (parsed && parsed.clientName) {
                    setWholesaleName(parsed.clientName);
                }
            }
        } catch(e) {}
    }, []);

    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-grow bg-background py-16">
                <div className="container">
                    <div className="mb-6">
                        <Link href="/" className="back-link">
                            ← Volver al inicio
                        </Link>
                    </div>

                    <div className="text-center mb-12">
                        <h1 className="font-quicksand text-4xl text-pink font-bold mb-4 flex-center justify-center">
                            {query ? `Resultados para "${query}"` : 
                                (categoria === 'capsula-argentina' ? (
                                    <>
                                        Cápsula Argentina
                                        <img src="https://flagcdn.com/w40/ar.png" alt="Argentina" style={{width: '32px', height: 'auto', objectFit: 'contain', marginLeft: '10px'}} />
                                    </>
                                ) : getCategoryTitle(categoria))
                            }
                        </h1>
                        <p className="text-gray-600">
                            {query ? "Encontramos estos productos para vos:" : getCategoryDescription(categoria)}
                        </p>

                        {/* Botones de vista — solo visibles en mobile */}
                        <div className="view-toggle-bar">
                            <button
                                className={`view-toggle-btn ${viewMode === 'single' ? 'active' : ''}`}
                                onClick={() => setViewMode('single')}
                                title="Vista lista"
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="4" width="18" height="5" rx="1"/><rect x="3" y="10" width="18" height="5" rx="1"/><rect x="3" y="16" width="18" height="5" rx="1"/></svg>
                            </button>
                            <button
                                className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                                onClick={() => setViewMode('grid')}
                                title="Vista cuadrícula"
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/></svg>
                            </button>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex justify-center items-center py-32">
                            <div className="w-12 h-12 border-4 border-pink border-t-transparent rounded-full animate-spin"></div>
                        </div>
                    ) : filteredProducts.length === 0 ? (
                        <div className="text-center py-20 bg-white rounded-2xl shadow-sm border border-gray-100 max-w-2xl mx-auto">
                            <span className="text-5xl mb-4 block">🔍</span>
                            <h2 className="text-2xl font-quicksand font-bold text-gray-800 mb-2">No encontramos resultados</h2>
                            <p className="text-gray-500 mb-6">No hay productos que coincidan con tu búsqueda.</p>
                        </div>
                    ) : (
                        <div className={`products-grid ${viewMode === 'grid' ? 'mobile-grid-2' : ''}`}>
                            {filteredProducts.map(product => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    )}
                </div>
            </main>
            <Footer />

            <style>{`
                .products-grid {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 2rem;
                }
                .flex-center {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .flex-col { flex-direction: column; }
                .min-h-screen { min-height: 100vh; }
                .flex-grow { flex-grow: 1; }
                .text-center { text-align: center; }
                .mb-12 { margin-bottom: 3rem; }
                .mb-4 { margin-bottom: 1rem; }
                .mb-2 { margin-bottom: 0.5rem; }
                .mb-6 { margin-bottom: 1.5rem; }
                .py-16 { padding-top: 4rem; padding-bottom: 4rem; }
                .py-20 { padding-top: 5rem; padding-bottom: 5rem; }
                .text-4xl { font-size: 2.25rem; line-height: 2.5rem; }
                .text-5xl { font-size: 3rem; line-height: 1; }
                .text-2xl { font-size: 1.5rem; line-height: 2rem; }
                .font-bold { font-weight: 700; }
                .text-gray-600 { color: #4B5563; }
                .text-gray-800 { color: #1f2937; }
                .text-gray-500 { color: #6b7280; }
                .text-pink { color: var(--pastel-pink); }
                .bg-background { background-color: #fafafa; }
                .bg-white { background-color: #fff; }
                .rounded-2xl { border-radius: 1rem; }
                .shadow-sm { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
                .border { border-width: 1px; }
                .border-gray-100 { border-color: #f3f4f6; }
                .max-w-2xl { max-width: 42rem; }
                .mx-auto { margin-left: auto; margin-right: auto; }
                .block { display: block; }

                .back-link {
                    display: inline-flex;
                    align-items: center;
                    color: #6b7280;
                    text-decoration: none;
                    font-weight: 500;
                    font-size: 0.95rem;
                    transition: color 0.2s;
                }
                .back-link:hover {
                    color: var(--pastel-pink);
                }

                /* Botones de vista: solo visibles en mobile */
                .view-toggle-bar {
                    display: none;
                    justify-content: center;
                    gap: 10px;
                    margin-top: 14px;
                }
                .view-toggle-btn {
                    background: #f3f4f6;
                    border: 2px solid transparent;
                    border-radius: 10px;
                    padding: 7px 10px;
                    cursor: pointer;
                    color: #666;
                    display: flex;
                    align-items: center;
                    transition: all 0.2s;
                }
                .view-toggle-btn.active {
                    background: #fff0f3;
                    border-color: #D47792;
                    color: #D47792;
                }

                @media (max-width: 900px) {
                    .products-grid { grid-template-columns: repeat(2, 1fr); }
                }
                @media (max-width: 600px) {
                    .view-toggle-bar { display: flex; }
                    .products-grid { grid-template-columns: 1fr; gap: 1rem; }
                    .products-grid.mobile-grid-2 { grid-template-columns: repeat(2, 1fr); gap: 0.75rem; }
                }
            `}</style>
        </div>
    );
}

export default function ProductosPage() {
    return (
        <Suspense fallback={<div>Cargando productos...</div>}>
            <ProductosContent />
        </Suspense>
    );
}
