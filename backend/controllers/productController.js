const db = require("../config/db");
function getCategoryId(categoryName) {
  const categoryMap = {
    "Gaming Desktops": "desktops",
    "Graphics Cards": "gpus",
    "Processors": "cpus",
    "RAM & Memory": "ram",
    "SSD & Storage": "ssds",
    "Monitors": "monitors",
    "Accessories": "accessories",
    "Cases & Cooling": "cases"
  };

  return categoryMap[categoryName] || "all";
}

async function getProducts(req, res) {
  try {
    const [products] = await db.query(`
      SELECT
        p.id,
        p.name,
        p.brand,
        p.category_id,
        c.name AS category,
        p.price,
        p.mrp,
        p.rating,
        p.reviews,
        p.stock,
        p.badge,
        p.description,
        p.specs,
        p.full_specs
      FROM products p
      JOIN categories c
        ON p.category_id = c.id
      ORDER BY p.id ASC
    `);

    const formattedProducts = products.map((p) => ({
      id: String(p.id),
      name: p.name,
      brand: p.brand,

      // Convert database category_id to frontend category ID
      cat: getCategoryId(p.category),

      price: Number(p.price),
      mrp: Number(p.mrp),
      rating: Number(p.rating),
      reviews: Number(p.reviews),
      stock: p.stock,
      badge: p.badge,

      desc: p.description,

      specs:
        typeof p.specs === "string"
          ? JSON.parse(p.specs)
          : p.specs,

      full:
        typeof p.full_specs === "string"
          ? JSON.parse(p.full_specs)
          : p.full_specs
    }));

    res.status(200).json({
      success: true,
      count: formattedProducts.length,
      data: formattedProducts
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch products"
    });
  }
}
// GET SINGLE PRODUCT
async function getProductById(req, res) {
    try {
        const { id } = req.params;

        const [products] = await db.query(
            `
            SELECT
                p.id,
                p.name,
                p.brand,
                p.category_id,
                c.name AS category,
                p.price,
                p.mrp,
                p.rating,
                p.reviews,
                p.stock,
                p.badge,
                p.description,
                p.specs,
                p.full_specs
            FROM products p
            JOIN categories c
                ON p.category_id = c.id
            WHERE p.id = ?
            `,
            [id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        const product = products[0];

        product.specs =
            typeof product.specs === "string"
                ? JSON.parse(product.specs)
                : product.specs;

        product.full_specs =
            typeof product.full_specs === "string"
                ? JSON.parse(product.full_specs)
                : product.full_specs;

        res.status(200).json({
            success: true,
            data: product
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch product"
        });
    }
}


// EXPORT CONTROLLERS
module.exports = {
    getProducts,
    getProductById
};