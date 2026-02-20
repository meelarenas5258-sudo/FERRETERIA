CREATE TABLE `products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`category` varchar(100) NOT NULL,
	`type` varchar(100),
	`size` varchar(100),
	`price` int NOT NULL,
	`stock` int NOT NULL DEFAULT 0,
	`barcode` varchar(100),
	`description` text,
	`active` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `products_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sale_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`saleId` int NOT NULL,
	`productId` int NOT NULL,
	`productName` varchar(255) NOT NULL,
	`productCategory` varchar(100) NOT NULL,
	`unitPrice` int NOT NULL,
	`quantity` int NOT NULL,
	`itemDiscount` int NOT NULL DEFAULT 0,
	CONSTRAINT `sale_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sales` (
	`id` int AUTO_INCREMENT NOT NULL,
	`folio` varchar(20) NOT NULL,
	`saleDate` timestamp NOT NULL DEFAULT (now()),
	`subtotal` int NOT NULL,
	`discount` int NOT NULL DEFAULT 0,
	`tax` int NOT NULL,
	`total` int NOT NULL,
	`paymentMethod` varchar(50) NOT NULL,
	`cashReceived` int,
	`change` int,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sales_id` PRIMARY KEY(`id`),
	CONSTRAINT `sales_folio_unique` UNIQUE(`folio`)
);
