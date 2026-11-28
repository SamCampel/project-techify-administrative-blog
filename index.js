const express = require("express");
const app = express();
const bodyParser = require("body-parser");
const session = require("express-session");
const connection = require("./database/database");

const categoriesController = require("./categories/CategoriesController");
const articlesController = require("./articles/ArticlesController");
const usersController = require("./users/UsersController");
const adminAuth = require("./middlewares/adminAuth");

const Article = require("./articles/Article");
const Category = require("./categories/Category");
const User = require("./users/User");

// View engine
app.set('view engine','ejs');

// Sessions
// O segredo assina o cookie de login: nunca deve ficar no código.
if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET não definida. Crie no .env (veja .env.example).");
}

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 30000000, httpOnly: true, sameSite: "lax" }
}));

app.use((req, res, next) => {
    res.locals.isAdmin = !!req.session && !!req.session.user && req.session.user.isAdmin === true;
    next();
});

// Static
app.use(express.static('public'));

//Body parser
app.use(bodyParser.urlencoded({extended: false}));
app.use(bodyParser.json());

// Database

connection
    .authenticate()
    .then(() => {
        console.log("Conexão feita com sucesso!");
    }).catch((error) => {
        console.log(error);
    })

connection.sync({ force: false })
    .then(() => {
        console.log("Tabelas sincronizadas!");
    })
    .catch((error) => {
        console.log("Erro ao sincronizar tabelas:", error);
    });

// Protect every current and future route under the admin namespace.
app.use("/admin", adminAuth);

app.use("/",categoriesController);    
app.use("/",articlesController);
app.use("/",usersController);

app.get("/admin/dashboard", adminAuth, (req, res) => {
    Article.count().then(totalArticles => {
        User.count().then(totalUsers => {
            Category.count().then(totalCategories => {
                res.render("admin/dashboard/index", {
                    totalArticles,
                    totalUsers,
                    totalCategories
                });
            });
        });
    });
});

app.get("/", (req, res) => {
    Article.findAll({
        order:[
            ['id','DESC']
        ],
        limit: 4
    }).then(articles => {
        Category.findAll().then(categories => {
            res.render("index", {articles: articles, categories: categories});
        });
    });
})

app.get("/:slug",(req, res) => {
    var slug = req.params.slug;
    Article.findOne({
        where: {
            slug: slug
        }
    }).then(article => {
        if(article != undefined){
            Category.findAll().then(categories => {
                res.render("article", {article: article, categories: categories});
            });
        }else{
            res.redirect("/");
        }
    }).catch( err => {
        res.redirect("/");
    });
})

app.get("/category/:slug",(req, res) => {
    var slug = req.params.slug;
    Category.findOne({
        where: {
            slug: slug
        },
        include: [{model: Article}]
    }).then( category => {
        if(category != undefined){
            Category.findAll().then(categories => {
                res.render("index",{articles: category.articles,categories: categories});
            });
        }else{
            res.redirect("/");
        }
    }).catch( err => {
        res.redirect("/");
    })
})


app.listen(1212, () => {
    console.log("O servidor está rodando!")
})