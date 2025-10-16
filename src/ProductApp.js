import React, { useState, useEffect } from 'react';
import './ProductApp.css';
import sampleImage from './assets/sample-image.jpg';

function ProductApp() {
  const [products, setProducts] = useState([]);
  const [segmentInput, setSegmentInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cart, setCart] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;
  const FIELD_TYPES = {
    price: 'number',
    stock_quantity: 'number',
    title: 'string',
    category: 'string',
    stock_status: 'string',
    on_sale: 'boolean',
  };

  const ALLOWED_OPERATORS = {
    number: ['=', '!=', '>', '<', '>=', '<='],
    string: ['=', '!='],
    boolean: ['=', '!='],
  };

  function validateSegmentInput(text) {
    const errors = [];
    const lines = text.split('\n').filter(Boolean);

    lines.forEach((line, idx) => {
      const match = line.match(/^(\w+)\s*([!<>=]+)\s*(.+)$/);
      if (!match) {
        errors.push(`Line ${idx + 1}: Invalid format`);
        return;
      }
      const [, field, op, value] = match;
      const type = FIELD_TYPES[field];
      if (!type) {
        errors.push(`Line ${idx + 1}: Unknown field "${field}"`);
        return;
      }
      if (!ALLOWED_OPERATORS[type].includes(op)) {
        errors.push(`Line ${idx + 1}: Operator "${op}" not allowed for ${type} field "${field}"`);
        return;
      }
      // Optionally, check value type
      if (type === 'number' && isNaN(Number(value))) {
        errors.push(`Line ${idx + 1}: Value "${value}" is not a valid number for field "${field}"`);
      }
      if (type === 'boolean' && !['true', 'false'].includes(value.toLowerCase())) {
        errors.push(`Line ${idx + 1}: Value "${value}" is not a valid boolean for field "${field}"`);
      }
    });

    return errors;
  }

  const fetchProducts = async (pageNum = 1, limitNum = 10) => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`api/products?page=${pageNum}&limit=${limitNum}`);
      const data = await res.json();
      setProducts(data.products);
      setPages(data.pages);
      setTotal(data.total);
    } catch {
      setError('Failed to fetch products');
    }
    setLoading(false);
  };

  useEffect(() => { fetchProducts(page, limit); }, [page]);

  function parseSegmentInput(text) {
    return text.split('\n').filter(Boolean).map(line => {
      const match = line.match(/^(\w+)\s*([!<>=]+)\s*(.+)$/);
      if (!match) return null;
      return { field: match[1], op: match[2], value: match[3] };
    }).filter(Boolean);
  }

  const applySegment = async () => {
    const errors = validateSegmentInput(segmentInput);
    if (errors.length) {
      setError(errors.join('\n'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const conditions = parseSegmentInput(segmentInput);
      console.log('Applying conditions:', conditions);
      const res = await fetch('segments/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conditions }),
      });
      const data = await res.json();
      setProducts(data);
      setPages(1);
      setTotal(data.length || 0);
      setPage(1);
    } catch {
      setError('Segment filter failed');
    }
    setLoading(false);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pages) {
      setPage(newPage);
    }
  };

  return (
    <div className="container">
      <header>
        <h1>Ecommerce Store</h1>
      </header>
      {/* Filter Box Mock UI */}
      <section className="segment-outer">
        <div className="segment-box">
          <h2 className="segment-title">Define Filter Conditions</h2>
          <label className="segment-label">Enter filter rules (one per line):</label>
          <textarea
            id="segmentArea"
            className="segment-textarea"
            value={segmentInput}
            onChange={e => setSegmentInput(e.target.value)}
            placeholder={`price > 5000\ncategory = Smartphones\nstock_status = instock\nbrand != Samsung\nrating >= 4.0`}
            rows={7}
          />
          <div className="segment-example">
            Examples: price &gt; 5000, category = Smartphones, stock_status = instock
          </div>
          <div className="segment-btn-row">
            <button className="filter-btn" onClick={applySegment}>▼ Evaluate Filter</button>
            <button className="reset-btn" onClick={() => { setSegmentInput(''); setPage(1); fetchProducts(1, limit); }}>↺ Reset</button>
          </div>
          <div className="supported-ops">
            Supported operators: != &nbsp; = &nbsp; &gt; &nbsp; &lt; &nbsp; &gt;= &nbsp; &lt;=
          </div>
        </div>
      </section>
      {loading && <p className="loading">Loading products...</p>}
      {error && <p className="error">{error}</p>}
      <section className="product-grid">
        {products.length > 0 ? (
          products.map(p => (
            <div className="product-card" key={p._id}>
              <div className="image-placeholder"><img src={sampleImage} alt="Product" width={200} height={200} /></div>
              <h2 className="product-title">{p.title}</h2>
              <p className="product-category">{p.category}</p>
              <p className="product-price">{p.price ? `₹${p.price}` : 'Price on request'}</p>
              <p className={`stock-status ${p.stock_status === 'instock' ? 'instock' : 'outofstock'}`}>
                {p.stock_status === 'instock' ? 'In Stock' : 'Out of Stock'}
              </p>
              <div className="tags">
                {p.tags.map((tag, idx) => <span key={idx} className="tag">{tag}</span>)}
              </div>
            </div>
          ))
        ) : (
          <p className="no-products">No products found.</p>
        )}
      </section>
      {/* Pagination Controls */}
      <div className="pagination">
        <button
          className="page-btn"
          onClick={() => handlePageChange(page - 1)}
          disabled={page === 1}
        >
          &lt; Prev
        </button>
        {[...Array(pages)].map((_, idx) => (
          <button
            key={idx + 1}
            className={`page-btn${page === idx + 1 ? ' active' : ''}`}
            onClick={() => handlePageChange(idx + 1)}
          >
            {idx + 1}
          </button>
        ))}
        <button
          className="page-btn"
          onClick={() => handlePageChange(page + 1)}
          disabled={page === pages}
        >
          Next &gt;
        </button>
        <span className="page-info">Page {page} of {pages} ({total} products)</span>
      </div>
    </div>
  );
}

export default ProductApp;