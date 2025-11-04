const express = require("express");
const path = require("path");
const axios = require("axios");
const app = express();
const PORT = process.env.PORT || 3000;

// middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// frontpage
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});


app.post("/search", (req, res) => {
  const term = (req.body.q || "").trim();
  const src = (req.body.src || "demo").toLowerCase();
  console.log("Form search:", { term, src });
  res.redirect("/#q=" + encodeURIComponent(term) + "&src=" + encodeURIComponent(src));
});

// API
app.get("/api/search", async (req, res) => {
  const q = (req.query.q || "phone").trim();
  const src = (req.query.src || "demo").toLowerCase();

  try {
    // GitHub
    if (src === "github") {
      const { data } = await axios.get("https://api.github.com/search/repositories", {
        params: { q },
        headers: { Accept: "application/vnd.github+json" },
        timeout: 6000
      });
      const items = (data.items || []).slice(0, 5).map(r => ({
        name: r.full_name,
        stars: r.stargazers_count,
        url: r.html_url,
        description: r.description || ""
      }));
      return res.json({ source: "github", total: data.total_count, top5: items });
    }

    // DemoJSON
    const { data } = await axios.get("https://dummyjson.com/products/search", {
      params: { q, limit: 5 },
      timeout: 6000
    });
    const items = (data.products || []).map(p => ({
      title: p.title,
      price: p.price,
      brand: p.brand,
      rating: p.rating
    }));
    return res.json({ source: "demo", total: data.total, top5: items });

  } catch (e) {
    console.error("Search error:", e.message);
    const status = e.response?.status || 502;
    const msg = e.response?.data?.message || e.message;
    return res.status(status).json({ error: msg });
  }
});

// server on
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
