import { Cart } from "../models/cartModel.js";
import { Product } from "../models/productModel.js";

export const getCart = async(req,res) => {
    try{
        const userId  =req.id;
        const cart = await Cart.findOne({userId}).populate("items.productId");
        if(!cart){
            return res.status(404).json({
                success:false,
                message:"Cart not found",
                cart: []
            })
        }
        return res.status(200).json({
            success:true,
            message:"Cart found",
            cart
        })

    } catch(error){
       return  res.status(500).json({
        success:false,        message:"Failed to get cart",
        message:error.message
       })
    }
}

// export const addToCart = async(req,res) => {
//     try{
//         const userId = req.id;
//         const {productId} = req.body;

//         // check if product is exist 
//         const product = await Product.findById(productId)
//         if(!product){
//             return res.status(404).json({
//                 success:false,
//                 message:"Product not found"
//             })
//         }

//            // 🚨 Validate price (VERY IMPORTANT)
//     const price = Number(product.price); // ✅ FIXED (was product.productPrice)
//     if (isNaN(price)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid product price"
//       });
//     }
//         // find the user cart (if exist)
//         let cart = await Cart.findOne({userId});
//         if(!cart){
//             cart = new Cart({
//                 userId,
//                 items: [{ productId, quantity: 1 , price: Number(product.productPrice) }],
//                 totalPrice: Number(product.productPrice)
//             })
//         } else {
//            // find the product already in the class 
//               const itemIndex = cart.items.findIndex(item => item.productId.toString() === productId
//             )
//             if(itemIndex > -1){
//                 cart.items[itemIndex].quantity += 1;
//         } else{
//             // if new pro push to cart 
//             cart.items.push({productId, quantity:1, price: Number(product.productPrice)})
//         }
//          // recalculate total price     
//         cart.totalPrice = cart.items.reduce((total, item) => total + item.price * item.quantity);
//         }
//         // save update cart
//         await cart.save();
//         // populate product details before sending response
//         const populatedCart = await Cart.findById(cart._id).populate("items.productId");
//        res.status(200).json({
//         success:true,
//         message:"Product added to cart",
//         cart: populatedCart
//        })
//     } catch(error){
//          return  res.status(500).json({
//         success:false,       
//         message:error.message
//        })
//     }
// }

export const addToCart = async (req, res) => {
  try {
    const userId = req.id;
    const { productId } = req.body;

    // 🔍 Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    // 🚨 Validate price (VERY IMPORTANT)
    const price = Number(product.productPrice || product.price); // ✅ FIXED (was product.price mapped by mistake)
    if ( !price || isNaN(price)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product price"
      });
    }
    console.log("Product price:", price); // ✅ Debug log for price

    // 🛒 Find user's cart
    let cart = await Cart.findOne({ userId });

    if (!cart) {
      // ✅ Create new cart
      cart = new Cart({
        userId,
        items: [
          {
            productId,
            quantity: 1,
            price: price
          }
        ],
        totalPrice: price
      });
    } else {
      // 🔍 Check if product already exists in cart
      const itemIndex = cart.items.findIndex(
        item => item.productId.toString() === productId
      );

      if (itemIndex > -1) {
        // ✅ Product exists → increase quantity
        cart.items[itemIndex].quantity += 1;
      } else {
        // ✅ New product → add to cart
        cart.items.push({
          productId,
          quantity: 1,
          price: price
        });
      }

      // ✅ Recalculate total price (IMPORTANT FIX: added 0)
      cart.totalPrice = cart.items.reduce(
        (total, item) => total + item.price * item.quantity,
        0
      );
    }

    // 💾 Save cart
    await cart.save();

    // 🔄 Populate product details
    const populatedCart = await Cart.findById(cart._id).populate("items.productId");

    return res.status(200).json({
      success: true,
      message: "Product added to cart",
      cart: populatedCart
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const updateQuantity = async(req,res) => {
    try{
        const userId = req.id;
        const {productId, type} = req.body;

        let cart = await Cart.findOne({userId});
        if(!cart){
            return res.status(404).json({
                success:false,
                message:"Cart not found"
            })
        }
        const item = cart.items.find(item => item.productId.toString() === productId);

        if(!item){
            return res.status(404).json({
                success:false,
                message:"Item not found in cart"
            })
        }
        if(type === "increment"){
            item.quantity += 1;
        } else if(type === "decrement" && item.quantity > 1){
            item.quantity -= 1;
        }
  cart.totalPrice = cart.items.reduce((acc, item) => acc + item.price * item.quantity, 0);
        await cart.save();
        cart = await Cart.findById(cart._id).populate("items.productId");
         res.status(200).json({
            success:true,
            message:"Cart updated",
            cart
        })

} catch(error){
     return  res.status(500).json({
    success:false,
    message:error.message
   })
}
}

export const removeFromCart = async(req,res) => {
    try{
        const userId = req.id;
        const {productId} = req.params;   
        let cart = await Cart.findOne({userId});
        if(!cart){
            return res.status(404).json({
                success:false,
                message:"Cart not found"
            })
        }
        cart.items = cart.items.filter(item => item.productId.toString() !== productId);
        cart.totalPrice = cart.items.reduce((acc, item) => acc + item.price * item.quantity, 0);

        cart = await cart.populate("items.productId");
        await cart.save();
        cart = await Cart.findById(cart._id).populate("items.productId");
        res.status(200).json({
            success:true,
            message:"Item removed from cart",
            cart
        })



    }catch(error){
         return  res.status(500).json({
        success:false,
        message:error.message
       })
    }
}