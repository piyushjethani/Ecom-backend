import razorpayInstance from "../config/razorpay.js"
import { Cart } from "../models/cartModel.js"
import { Order } from "../models/orderModel.js"
import crypto from 'crypto'

export const createOrder = async (req, res) => {
  try {
    const rawProducts = req.body.products || req.body.product || []
    const products = Array.isArray(rawProducts)
      ? rawProducts.map((item) => ({
          productid: item.productid || item.productId || item.productid,
          quantity: item.quantity || 1,
        }))
      : []

    const { amount, tax, shipping, currency } = req.body
    const options = {
      amount: Math.round(Number(amount) * 100), // convert to paise
      currency: currency || "INR",
      receipt: `receipt_${Date.now()}`
    }
    // save order in db
    const razorpayOrder = await razorpayInstance.orders.create(options)

    // save order in db
    const newOrder = new Order({
      user: req.user._id,
      products,
      amount,
      tax,
      shipping,
      currency,
      status: "Pending",
      razorpayOrderId: razorpayOrder.id

    })
    await newOrder.save()
    res.json({
      success: true,
      order: razorpayOrder,
      dbOrder: newOrder
    })

  } catch (error) {
    console.log("Error in create order :", error)
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, paymentFailed } = req.body
    const userId = req.user._id

    if (paymentFailed) {
      const order = await Order.findOneAndUpdate(
        { razorpayOrderId: razorpay_order_id },
        { status: "Failed" },
        { new: true }
      )
      return res.status(400).json({ success: false, message: "Payment failed", order })
    }

    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_SECRET)
      .update(sign.toString())
      .digest("hex");

    if (expectedSignature === razorpay_signature) {
      const order = await Order.findOneAndUpdate(
        { razorpayOrderId: razorpay_order_id },
        {
          status: "Paid",
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature
        },
        { new: true }
      );

      await Cart.findOneAndUpdate(
        { userId },
        { $set: { items: [], totalPrice: 0 } }
      );

      return res.json({ success: true, message: "Payment verified", order });
    }

    await Order.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      { status: "Failed" },
      { new: true }
    );

    return res.status(400).json({
      success: false,
      message: "Invalid Signature"
    })
  } catch (error) {
    console.error("❌ Error in verify Payment:", error)
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

export const getMyOrder = async (req, res) => {
  try {
    const userId = req.id;
    const orders = await Order.find({ user: userId })
      .populate({ path: "products.productid", select: "productName productPrice productImg" })
      .populate("user", "firstName lastName email")

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    })

  } catch (error) {
    console.log("Error fatching user orders :", error)
    res.status(500).json({ message: error.message })
  }
}
// admin only
export const getUserOrders = async (req, res) => {
  try {
    const { userId } = req.params;
    const orders = await Order.find({ user: userId })
      .populate({ path: "products.productid", select: "productName productPrice productImg" })
      .populate("user", "firstName lastName email")

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    })

  } catch (error) {
    console.error("Error fatching user orders :", error)
    res.status(500).json({ message: error.message })
  }
}

export const getallOrdersAdmin = async (req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate("user", "firstName lastName email")
      .populate("products.productid", "productName productPrice")

    res.json({
      success: true,
      count: orders.length,
      orders,
    })

  } catch (error) {
    console.log(error)
    res.status(500).json({
      success: false,
      message: "failed to fatch all products",
      error: error.message
    })
  }
}

export const getSalesData = async (req, res) => {
  try {
        // Total counts
    const totalUsers = await User.countDocuments({});
    const totalProducts = await Product.countDocuments({});
    const totalOrders = await Order.countDocuments({ status: "Paid" });

    // 🔹 Total sales amount
    const totalSaleAgg = await Order.aggregate([
      { $match: { status: "Paid" } },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" },
        },
      },
    ]);

    const totalSales = totalSaleAgg[0]?.total || 0;

    // 🔹 Sales grouped by date (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const salesByDate = await Order.aggregate([
      {
        $match: {
          status: "Paid",
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
            },
          },
          amount: { $sum: "$amount" },
        },
      },
      { $sort: { _id: 1 } }, // sort by date
    ]);
    console.log("Sales by date:", salesByDate)

    const formatedSales = salesByDate.map((item) => ({
      date: item._id,
      amount: item.amount,
    }));
    console.log("Formated sales by date:", formatedSales);

    // 🔹 Response
    res.json({
      success: true,
      totalUsers,
      totalProducts,
      totalOrders,
      totalSales,
      sales: formatedSales,
    });


  } catch (error) {
    console.error("Error fetching sales data:", error)
    res.status(500).json({
      success: false,
      message: "Failed to fetch sales data",
      error: error.message
    })
  }
}


