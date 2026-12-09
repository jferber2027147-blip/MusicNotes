const mysql = require('mysql2');
const crypto = require("crypto");


const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root', 
    password: 'root', 
    database: 'musicNotes'
  });


connection.connect((err) => {
    if (err) throw err;
    console.log('Connected to MySQL!');

    connection.query(
    "CREATE TABLE IF NOT EXISTS users (" +
    "userId INT AUTO_INCREMENT PRIMARY KEY, " +
    "username VARCHAR(50) NOT NULL UNIQUE, " +
    "passwordHash VARCHAR(255) NOT NULL, " +
    "createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP)"
  );
    connection.query(
    "CREATE TABLE IF NOT EXISTS reviews (" +
    "reviewId INT AUTO_INCREMENT PRIMARY KEY, " +
    "username VARCHAR(50) NOT NULL, " +
    "itemType VARCHAR(10) NOT NULL, " +
    "title VARCHAR(100) NOT NULL, " +
    "artist VARCHAR(100) NOT NULL, " +
    "rating INT NOT NULL, " +
    "body TEXT NOT NULL, " +
    "createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP)"
  );
    connection.query(
    "CREATE TABLE IF NOT EXISTS comments (" +
    "commentId INT AUTO_INCREMENT PRIMARY KEY, " +
    "reviewId INT NOT NULL, " +
    "username VARCHAR(50) NOT NULL, " +
    "body VARCHAR(500) NOT NULL, " +
    "createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP)"
  );
});

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return salt + ":" + hash;
}

function checkPassword(password, stored) {
  const parts = stored.split(":");
  const test = crypto.scryptSync(password, parts[0], 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(parts[1], "hex"), Buffer.from(test, "hex"));
}

// Checks in the database whether this username is an admin
function verifyAdmin(username, callback) {
  connection.query(
    "SELECT role FROM users WHERE username = ?",
    [username],
    function(err, rows) {
      callback(!err && rows.length > 0 && rows[0].role === 'admin');
    }
  );
}

var services_sql = function(app) {

    app.post('/create-account', function(req, res) {
          const username = req.body.username;
          const password = req.body.password;

          if (!username || !password) {
            return res.json({msg: "Please enter an email and password."});
          }

          connection.query("INSERT INTO users (username, passwordHash) VALUES (?, ?)",
            [username, hashPassword(password)],
            function(err) {
              if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                  return res.json({msg: "That email is already registered."});
                }
                console.log(err);
                return res.json({msg: "Something went wrong saving your account."});
              }
              console.log("New account created: " + username);
              return res.json({msg: "Account created! You can log in now."});
          });
    });

    app.post('/login', function(req, res) {
          const username = req.body.username;
          const password = req.body.password;

          if (!username || !password) {
            return res.json({msg: "Please enter an email and password."});
          }

          connection.query("SELECT * FROM users WHERE username = ?",
            [username],
            function(err, rows) {
              if (err) {
                console.log(err);
                return res.json({msg: "Something went wrong."});
              }
              if (rows.length === 0 || !checkPassword(password, rows[0].passwordHash)) {
                return res.json({msg: "Wrong email or password."});
              }
              return res.json({msg: "Welcome back, " + rows[0].username + "!", success: true, username: rows[0].username});
          });
    });
    
        
    app.post('/create-review', function(req, res) {
          const username = req.body.username;
          const itemType = req.body.itemType;
          const title = req.body.title;
          const artist = req.body.artist;
          const rating = parseInt(req.body.rating, 10);
          const body = req.body.body;

          if (!username || !title || !artist || !body) {
            return res.json({msg: "Please fill in every field."});
          }
          if (itemType !== "Song" && itemType !== "Album") {
            return res.json({msg: "Invalid type."});
          }
          if (!(rating >= 1 && rating <= 5)) {
            return res.json({msg: "Rating must be 1 to 5."});
          }

          connection.query(
            "INSERT INTO reviews (username, itemType, title, artist, rating, body) VALUES (?, ?, ?, ?, ?, ?)",
            [username, itemType, title, artist, rating, body],
            function(err) {
              if (err) {
                console.log(err);
                return res.json({msg: "Something went wrong saving your review."});
              }
              console.log("New review by " + username + ": " + title);
              return res.json({msg: "Review posted!", success: true});
          });
    });

    app.get('/user-reviews', function(req, res) {
          const username = req.query.username;

          connection.query(
            "SELECT * FROM reviews WHERE username = ? ORDER BY createdAt DESC",
            [username],
            function(err, rows) {
              if (err) {
                console.log(err);
                return res.json({msg: "Something went wrong.", reviews: []});
              }
              return res.json({reviews: rows});
          });
    });

    app.get('/get-review', function(req, res) {
          connection.query(
            "SELECT * FROM reviews WHERE reviewID = ? AND username = ?",
            [req.query.id, req.query.username],
            function(err, rows) {
              if (err) {
                console.log(err);
                return res.json({msg: "Something went wrong."});
              }
              if (rows.length === 0) {
                return res.json({msg: "Review not found."});
              }
              return res.json({review: rows[0]});
          });

        });

    app.put('/update-review', function(req, res) {
          const reviewId = req.body.reviewId;
          const username = req.body.username;
          const itemType = req.body.itemType;
          const title = req.body.title;
          const artist = req.body.artist;
          const rating = parseInt(req.body.rating, 10);
          const body = req.body.body;

          if (!reviewId || !username || !title || !artist || !body) {
            return res.json({msg: "Please fill in every field."});
          }
          if (itemType !== "Song" && itemType !== "Album") {
            return res.json({msg: "Invalid type."});
          }
          if (!(rating >= 1 && rating <= 5)) {
            return res.json({msg: "Rating must be 1 to 5."});
          }

    connection.query(
            "UPDATE reviews SET itemType = ?, title = ?, artist = ?, rating = ?, body = ? WHERE reviewId = ? AND username = ?",
            [itemType, title, artist, rating, body, reviewId, username],
            function(err, result) {
              if (err) {
                console.log(err);
                return res.json({msg: "Something went wrong saving your changes."});
              }
              if (result.affectedRows === 0) {
                return res.json({msg: "Review not found."});
              }
              console.log("Review " + reviewId + " updated by " + username);
              return res.json({msg: "Review updated!", success: true});
          });
            
       });

    app.delete('/delete-review', function(req, res) {
      const reviewId = req.body.reviewId;
      const username = req.body.username;

      if (!reviewId || !username) {
        return res.json({msg: "Missing Information"});
      }
      
      connection.query(
        "DELETE FROM reviews WHERE reviewID = ? AND username = ?",
        [reviewId, username],
        function (err, result) {
          if(err) {
            console.log(err);
            return res.json({msg: "Something went wrong deleting your review."})
          }
          if(result.affectedRows === 0) {
            return res.json({msg: "Review not found."})
          }

          connection.query("DELETE FROM comments WHERE reviewId = ?", [reviewId]);

          console.log("Review " + reviewId + " deleted by" + username);
          return res.json({msg: "Review deleted.", success: true});
        });
    });

        // Admin login: only works for accounts whose role is 'admin'
    app.post('/admin-login', function(req, res) {
          const username = req.body.username;
          const password = req.body.password;

          if (!username || !password) {
            return res.json({msg: "Please enter an email and password."});
          }

          connection.query(
            "SELECT * FROM users WHERE username = ? AND role = 'admin'",
            [username],
            function(err, rows) {
              if (err) {
                console.log(err);
                return res.json({msg: "Something went wrong."});
              }
              if (rows.length === 0 || !checkPassword(password, rows[0].passwordHash)) {
                return res.json({msg: "Wrong admin email or password."});
              }
              return res.json({msg: "Welcome, admin.", success: true, username: rows[0].username});
          });
    });

    // Get every review (admins only)
    app.get('/admin-reviews', function(req, res) {
          verifyAdmin(req.query.username, function(isAdmin) {
            if (!isAdmin) {
              return res.status(403).json({msg: "Admins only."});
            }
            connection.query("SELECT * FROM reviews ORDER BY createdAt DESC", function(err, rows) {
              if (err) {
                console.log(err);
                return res.json({msg: "Something went wrong.", reviews: []});
              }
              return res.json({reviews: rows});
            });
          });
    });

    // Delete any review (admins only)
    app.delete('/admin-delete-review', function(req, res) {
          verifyAdmin(req.body.username, function(isAdmin) {
            if (!isAdmin) {
              return res.status(403).json({msg: "Admins only."});
            }
            connection.query(
              "DELETE FROM reviews WHERE reviewId = ?",
              [req.body.reviewId],
              function(err, result) {
                if (err) {
                  console.log(err);
                  return res.json({msg: "Something went wrong."});
                }
                if (result.affectedRows === 0) {
                  return res.json({msg: "Review not found."});
                }

                connection.query("DELETE FROM comments WHERE reviewId = ?", [req.body.reviewId]);

                console.log("Admin deleted review " + req.body.reviewId);
                return res.json({msg: "Review deleted.", success: true});
            });
          });
    });

    //Search bar function
    app.get('/search-all', function(req, res){
      const q = (req.query.q || "").trim();

      if (!q) {
        return res.json({users: [], artists: [], reviews: []});
      }
      // Treat % and _ typed by the user as plain characters
      const like = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";

      connection.query(
        "SELECT username FROM users WHERE username LIKE ? ORDER BY username LIMIT 20",
        [like],
        function(err, users) {
          if (err) {
            console.log(err);
            return res.json({msg: "Something went wrong.", users: [], artists: [], reviews: []});
          }

        connection.query(
            "SELECT artist, COUNT(*) AS reviewCount FROM reviews WHERE artist LIKE ? GROUP BY artist ORDER BY artist LIMIT 20",
            [like],
            function(err, artists) {
              if (err) {
                console.log(err);
                return res.json({msg: "Something went wrong.", users: [], artists: [], reviews: []});
              }

          connection.query(
            "SELECT reviewId, username, itemType, title, artist, rating, body, createdAT FROM reviews WHERE title LIKE ? OR artist LIKE ? ORDER BY createdAt DESC LIMIT 50",
            [like, like],
             function(err, reviews) {
              if (err) {
                console.log(err);
                return res.json({msg: "Something went wrong.", users: [], artists: [], reviews: []});
              }
              return res.json({users: users, artists: artists, reviews: reviews});
          });
        });
      });
    });

    // Get all comments on one review, oldest first
    app.get('/review-comments', function(req, res) {
          connection.query(
            "SELECT commentId, username, body, createdAt FROM comments WHERE reviewId = ? ORDER BY createdAt ASC",
            [req.query.reviewId],
            function(err, rows) {
              if (err) {
                console.log(err);
                return res.json({msg: "Something went wrong.", comments: []});
              }
              return res.json({comments: rows});
          });
    });

     // Add a comment to a review
    app.post('/add-comment', function(req, res) {
          const reviewId = req.body.reviewId;
          const username = req.body.username;
          const body = (req.body.body || "").trim();

          if (!reviewId || !username || !body) {
            return res.json({msg: "Please write a comment first."});
          }
          if (body.length > 500) {
            return res.json({msg: "Comments can be 500 characters at most."});
          }

          // Make sure the review exists before attaching a comment to it
          connection.query("SELECT reviewId FROM reviews WHERE reviewId = ?", [reviewId], function(err, rows) {
            if (err) {
              console.log(err);
              return res.json({msg: "Something went wrong."});
            }
            if (rows.length === 0) {
              return res.json({msg: "That review no longer exists."});
            }

            connection.query(
              "INSERT INTO comments (reviewId, username, body) VALUES (?, ?, ?)",
              [reviewId, username, body],
              function(err) {
                if (err) {
                  console.log(err);
                  return res.json({msg: "Something went wrong saving your comment."});
                }
                console.log("New comment by " + username + " on review " + reviewId);
                return res.json({msg: "Comment posted!", success: true});
            });
          });
    });

    // Delete your own comment
    app.delete('/delete-comment', function(req, res) {
          connection.query(
            "DELETE FROM comments WHERE commentId = ? AND username = ?",
            [req.body.commentId, req.body.username],
            function(err, result) {
              if (err) {
                console.log(err);
                return res.json({msg: "Something went wrong."});
              }
              if (result.affectedRows === 0) {
                return res.json({msg: "Comment not found."});
              }
              return res.json({msg: "Comment deleted.", success: true});
          });
    });
}

module.exports = services_sql;