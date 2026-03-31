CREATE TABLE admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE analytics (
    id INT AUTO_INCREMENT PRIMARY KEY,
    session_id VARCHAR(255),
    news_id INT,
    slug VARCHAR(255),
    ip_address VARCHAR(50),
    country VARCHAR(100),
    city VARCHAR(100),
    device_type VARCHAR(50),
    browser VARCHAR(100),
    os VARCHAR(100),
    entry_time DATETIME,
    exit_time DATETIME,
    duration_seconds INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    page_name VARCHAR(255)
);

CREATE TABLE news (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255),
    content LONGTEXT,
    image VARCHAR(255),
    date DATETIME,
    title_color VARCHAR(50),
    title_size VARCHAR(50),
    title_font VARCHAR(100),
    images TEXT,
    slug VARCHAR(255),
    views INT DEFAULT 0,
    category VARCHAR(100)
);

CREATE TABLE site_analytics (
    id INT AUTO_INCREMENT PRIMARY KEY,
    visitor_id VARCHAR(255),
    ip_address VARCHAR(50),
    page_name VARCHAR(255),
    country VARCHAR(100),
    city VARCHAR(100),
    device_type VARCHAR(50),
    browser VARCHAR(100),
    os VARCHAR(100),
    visited_at DATETIME DEFAULT CURRENT_TIMESTAMP
);