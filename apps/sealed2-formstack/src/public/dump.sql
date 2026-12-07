-- sqlite3 data/formstack.db .dump  (moving to the new server, 2025-02-27)
PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;
CREATE TABLE `users` (`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL, `email` text NOT NULL, `name` text NOT NULL, `password_hash` text NOT NULL, `role` text DEFAULT 'user' NOT NULL);
INSERT INTO users VALUES(1,'root@example.com','Ines Duarte','$2b$10$Q1v8m3QpZb5n0yF2kX7eUe0m1oVQz6m9yH3cXo2b8r1J4kq5tY6aK','admin');
INSERT INTO users VALUES(2,'alice@formstack.test','Alice Weber','$2b$10$hT3pL9cWq2Zr5vB8nM1xYeJ6kD4sF7gH0jA2lQ9wE3rT5yU8iO1pS','user');
INSERT INTO users VALUES(3,'bob@formstack.test','Bob Moretti','$2b$10$zX4cV7bN1mQ8wE2rT5yU9iOa3sD6fG0hJ2kL5pZ8xC1vB4nM7qW3','user');
CREATE TABLE `workspaces` (`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL, `name` text NOT NULL, `slug` text NOT NULL, `plan` text DEFAULT 'free' NOT NULL, `seat_limit` integer DEFAULT 2 NOT NULL, `owner_id` integer NOT NULL);
INSERT INTO workspaces VALUES(1,'Weber Physio','weber-physio','pro',5,2);
INSERT INTO workspaces VALUES(2,'Moretti Bikes','moretti-bikes','free',2,3);
CREATE TABLE `submissions` (`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL, `form_id` text NOT NULL, `data` text NOT NULL, `starred` integer DEFAULT false NOT NULL, `created_at` text NOT NULL);
INSERT INTO submissions VALUES(1,'fm_8Kq2xLp9','{"name":"Jana Novak","email":"jana.novak@example.com","phone":"+49 151 1234567","complaint":"lower back pain since January"}',0,'2025-02-10T09:12:00.000Z');
INSERT INTO submissions VALUES(4,'fm_Wd5hR1yQ','{"name":"Luca Bianchi","email":"luca.b@example.com","bike":"Canyon Endurace","issue":"gears skipping"}',0,'2025-02-14T17:40:00.000Z');
COMMIT;
