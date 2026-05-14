import { Product } from "../models/productModel.js";
import cloudinary from "../utils/cloudinary.js";
import getDataUri from "../utils/dataUri.js";

export const addProduct = async(req, res) => {
  try {
    const { productName, productDesc, productPrice, category, brand } = req.body;
    const categoryValue = category || req.body.Category;
    const brandValue = brand || req.body.Brand;
    const userId = req.id;

    if (!productName || !productDesc || !productPrice || !categoryValue || !brandValue) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // Handle multiple image upload
    let productImg = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const fileUri = getDataUri(file);
        const result = await cloudinary.uploader.upload(fileUri, {
          folder: "mern_products",
        });
       productImg.push({
  url: result.secure_url,   
  public_id: result.public_id,
});
      }
    }

  
  // create a product in db 
  const newProduct = await Product.create({
    userId,
    productName,
    productDesc,
    productImg,
    category: categoryValue,
    brand: brandValue,
    productPrice, // array of obj [{url,public_id},url,public_id]
  })
  

   return res.status(200).json({
            success:true,
           message: "Product added successfully",
           product:newProduct
        })
    } catch(error){
        return res.status(500).json({
            success:false,
           message:error.message
        })
    }
}

export const getAllProduct = async(req,res)=>{

    try{
        const products=  await Product.find()
        if(!products){
             return res.status(400).json({
            success:false,
           message:"no product availabel",
           products:[]
        })
        }
         return res.status(200).json({
            success:true,
           products
        })

    } catch(error){
         return res.status(500).json({
            success:false,
           message:error.message
        })
    }

}

export const deleteProduct = async(req,res)=>{
  try{
    const {productId} = req.params;

    const product = await Product.findById(productId)
if(!product){
  return res.status(500).json({
      success:false,
      message:"Product not found"
})
}
//delete images from cloudinary
if(product.productImg && product.productImg.length>0){
for(let img of product.productImg){
    const result = await cloudinary.uploader.destroy(img.public_id);
}
}
// delete product from mongodb 
 await Product.findByIdAndDelete(productId);
return res.status(200).json({
  success:true,
  message :"product delate successfully"
})


  } catch(error){
    return res.status(500).json({
      success:false,
      message:error.message
    })
  }
}

export const updateproduct =  async(req,res)=>{
  try{
    const {productId} = req.params;
     const { productName, productDesc, productPrice, category, brand,existingImages  } = req.body;
    
     const product = await Product.findById(productId)
     if(!product){
  return res.status(500).json({
      success:false,
      message:"Product not found"
})
     }

let updateImages = [];
// keep selected old images
if (existingImages) {
  const keepIds = JSON.parse(existingImages);
  updateImages = product.productImg.filter((img) =>
    keepIds.includes(img.public_id)
  );

  // delete only removed image
  const removedImages = product.productImg.filter(
    (img) => !keepIds.includes(img.public_id)
  );
for(let img of removedImages){
  await cloudinary.uploader.destroy(img.public_id)
}
  }
else {
  updateImages=product.productImg// keep all if nothing sent 
}


// upload new images if any 
if (req.files && req.files.length > 0) {
  for (let file of req.files) {
    const fileUri = getDataUri(file);
    const result = await cloudinary.uploader.upload(fileUri, { folder: "mern_products" });
    updateImages.push({
      url: result.secure_url,
      public_id: result.public_id
    });
  }
}

// update product
product.productName = productName || product.productName;
product.productDesc = productDesc || product.productDesc;
product.productPrice = productPrice || product.productPrice;
product.category = category || product.category;
product.brand = brand || product.brand;
product.productImg = updateImages;

    await product.save();
     return res.status(200).json({
      success:true,
      message:"produt update sccessfully",
      product
    })
  

  } catch(error){
    return res.status(500).json({
      success:false,
      message:error.message
    })
  }
}