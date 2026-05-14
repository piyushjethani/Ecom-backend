import multer from  "multer";
 const storage = multer.memoryStorage();

 // single uplod
 export const  singleUploade = multer({storage}).single("file")

 // multiple upload upto t5 images
 export const multipleUpload = multer({storage}).array("files",5);
//  router.post("/create", upload.array("productImg", 5), createProduct);
