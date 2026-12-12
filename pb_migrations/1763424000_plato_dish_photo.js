/// <reference path="../pb_data/types.d.ts" />
// AHT Fitness: recipe photos (spec "Feature: Nutrient breakdown (tables + pie charts) and recipe photos", slice s1).
// dishes.photo: one private picture (protected: a file token of a user who may view the recipe is needed, so only the owner
// nutritionist can load it). Phone photos are reduced on the device before upload; 5 MB is the server's backstop.
// Undo (ask first, it deletes the photos): /pb/pocketbase migrate down 1

migrate((app) => {
  const c = app.findCollectionByNameOrId("dishes");
  c.fields.add(new FileField({ name: "photo", maxSelect: 1, maxSize: 5242880, protected: true,
    mimeTypes: ["image/jpeg", "image/png", "image/webp"], thumbs: ["120x120", "400x400"] }));
  app.save(c);
}, (app) => {
  const c = app.findCollectionByNameOrId("dishes");
  c.fields.removeByName("photo");
  app.save(c);
});
