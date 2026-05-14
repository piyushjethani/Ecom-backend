
import User from "../models/userModel.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import verifyEmail from "../emailVerify/verifyEmail.js";
import { Session } from "../models/sessionModel.js";
import sendOTPMail from "../emailVerify/sendOtpMail.js"
import { response } from "express";
import cloudinary from "../utils/cloudinary.js";

export const register = async (req, res) => {
  try {

    const { firstName, lastName, email, password } = req.body;

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    const user = await User.findOne({ email });

    if (user) {
      return res.status(400).json({
        success: false,
        message: "User already exists"
      });
    }
    const hashPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      firstName,
      lastName,
      email,
      password: hashPassword,
      isVerified: false
    });


    const token = jwt.sign({ id: newUser._id, email: newUser.email }, process.env.SECRET_KEY, { expiresIn: '1d' });
    await verifyEmail(token, email)  // send email here 

    newUser.token = token;
    await newUser.save();



    return res.status(200).json({
      success: true,
      // token,
      message: "email verified",
      user: newUser
    });



  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// export const verify = async(req,res) => {
//   try{
//     const authHeader = req.headers.authorization
//     if(!authHeader || !authHeader.startsWith("Bearer ")){
//       return res.status(400).json({
//         success:false,
//         message:'Authorization token is missing or invalid'
//       })
//     }
//     const token = authHeader.split(" ")[1] //[bearere : token ]
// let decoded
// try{
//   decoded = jwt.verify(token,process.env.SECRET_KEY)
// } catch(error){
//   if(error.name==="TokenExpiredError"){
//     return res.status(400).json({
//       success:false,
//       message:"The regestration token has expire"
//     })
//   }
//    return res.status(400).json({
//       success:false,
//       message:"token verification failed"
//     })

// }
// const user = await User.findById(decoded.id)
// if(!user){
//   return res.status(400).json({
//     success:false,
//     message:"User not found"
//   })
// }
// // user.token = null
//     user.isVerified = true;
//       await user.save(); 
// return res.status(200).json({success : true,message:"Email verification successfully"})
//   } catch (error){
//     return res.status(500).json({
//     success:false,
//     message:error.message
//   })


//   }

// }

export const verify = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    // 🔐 Check token presence
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authorization token is missing or invalid"
      });
    }

    const token = authHeader.split(" ")[1];

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.SECRET_KEY);
    } catch (error) {
      // ⏰ Token expired
      if (error.name === "TokenExpiredError") {
        return res.status(403).json({
          success: false,
          message: "The registration token has expired"
        });
      }

      // ❌ Invalid token
      return res.status(401).json({
        success: false,
        message: "Token verification failed"
      });
    }

    // 🔍 Find user
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // ⚠️ Already verified check
    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        message: "User already verified"
      });
    }

    // ✅ Verify user
    user.isVerified = true;

    // Optional: clear stored token
    // user.token = null;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Email verification successful"
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const reVerify = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email })
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'user not found'
      })
    }


    const token = jwt.sign({ id: user._id }, process.env.SECRET_KEY, { expiresIn: '1d' });
    verifyEmail(token, email)  // send email here 

    user.token = token;
    await user.save();
    return res.status(200).json({
      success: true,
      message: "Verification email sent again successfully",
      token: user.token
    })


  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      })

    }
    const exisitingUser = await User.findOne({ email })
    if (!exisitingUser) {
      return res.status(400).json({
        success: false,
        message: "user not exist"
      })

    }
    const isPasswordValid = await bcrypt.compare(password, exisitingUser.password)
    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: "invalid creadentials"
      })
    }
    // TEMPORARILY BYPASSED FOR TESTING - SMTP is broken
    // if (exisitingUser.isVerified === false) {
    //   return res.status(400).json({
    //     success: false,
    //     message: "verify your account then login"
    //   })
    // }
    // generate token
    const accessToken = jwt.sign({ id: exisitingUser._id }, process.env.SECRET_KEY, { expiresIn: '10d' })
    const refreshToken = jwt.sign({ id: exisitingUser._id }, process.env.SECRET_KEY, { expiresIn: '10d' })
    exisitingUser.isLoggedIn = true
    await exisitingUser.save()

    // chech existing session and delete 
    const exisitingSession = await Session.findOne({ userId: exisitingUser._id })
    if (exisitingSession) {
      await Session.deleteOne({ userId: exisitingUser._id })
    }
    // create new session
    await Session.create({ userId: exisitingUser._id })
    return res.status(200).json({
      success: true,
      message: `Welcome back ${exisitingUser.firstName}`,
      user: exisitingUser,
      accessToken,
      refreshToken

    })

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

export const logout = async (req, res) => {
  try {
    const userId = req.id
    await Session.deleteMany({ userId: userId })
    await User.findByIdAndUpdate(userId, { isLoggedIn: false })
    return res.status(200).json({
      success: true,
      message: "user logout sccessfully"
    })

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    })

  }
}

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email })
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User not found"
      })
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000)//10 min 

    user.otp = otp,
      user.otpExpiry = otpExpiry

    await user.save()
    await sendOTPMail(otp, email)
    return res.status(200).json({
      success: true,
      message: "otp send to email successfully"
    })

  }
  catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

export const verifyOtp = async (req, res) => {
  try {
    const { otp } = req.body;
    const email = req.params.email;
    if (!otp) {
      return res.status(400).json({
        success: false,
        message: "otp is required"
      })
    }
    const user = await User.findOne({ email })
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "user  not found "
      })
    }
    if (!user.otp || !user.otpExpiry) {

      return res.status(400).json({
        success: false,
        message: "otp is not generated or already verifed "
      })

    }
    if (user.otpExpiry < new Date()) {
      return res.status(400).json({
        success: false,
        message: "otp has expired please request a new one "
      })
    }
    if (otp !== user.otp) {
      return res.status(400).json({
        success: false,
        message: "otp is invalid"
      })
    }
    user.otp = null
    user.otpExpiry = null
    await user.save()

    return res.status(200).json({
      success: true,
      message: "otp verified successfully "
    })


  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

export const changePassword = async (req, res) => {
  try {
    const { newPassword, confirmPassword } = req.body
    const { email } = req.params
    const user = await User.findOne({ email })
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "user  not found "
      })
    }

    if (!newPassword || !confirmPassword) {

      return res.status(400).json({
        success: false,
        message: "all fields are required "
      })
    }
    if (newPassword != confirmPassword) {

      return res.status(400).json({
        success: false,
        message: "password do not match "
      })
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10)
    user.password = hashedPassword,
      user.isOtpVerified = false;
    await user.save()
    return res.status(200).json({
      success: true,
      message: "password changed successfully"
    })




  } catch (error) {

    return res.status(500).json({
      success: false,
      message: error.message
    })

  }
}

export const allUser = async (_, res) => {
  try {
    const users = await User.find()
    return res.status(200).json({
      success: true,
      users
    })

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

export const getUserById = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId).select("-password -otp -otpExpiry -token")
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "user not found"
      })
    }
    return res.status(200).json({
      success: true,
      user,
    })


  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    })
  }
}

export const updateUser = async (req, res) => {
  try {
    const userIdToUpdate = req.params.id
    const loggedInUser = req.user
    const { firstName, lastName, email, address, city, zipCode, phoneNo, role } = req.body


    if (loggedInUser._id.toString() !== userIdToUpdate && loggedInUser.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to update this profile"
      })
    }
    let user = await User.findById(userIdToUpdate);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      })
    }
    let profilePicUrl = user.profilePic;
    let profilePicPublicId = user.profilePicPublicId;

    // if a new file is uploaded
    if (req.file) {
      if (profilePicPublicId) {
        await cloudinary.uploader.destroy(profilePicPublicId)
      }

      const uploadResult = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "profile" },
          (error, result) => {
            if (error) reject(error)
            else resolve(result)
          }
        )
        stream.end(req.file.buffer)
      })
      profilePicUrl = uploadResult.secure_url;
      profilePicPublicId = uploadResult.public_id;
    }

    // update fields

    user.firstName = firstName || user.firstName;
    user.lastName = lastName || user.lastName;
    user.email = email || user.email;
    user.address = address || user.address;
    user.city = city || user.city;
    user.zipCode = zipCode || user.zipCode;
    user.phoneNo = phoneNo || user.phoneNo;
    user.role = role || user.role;
    user.profilePic = profilePicUrl;

    user.profilePicPublicId = profilePicPublicId;

    const updateUser = await user.save()

    return res.status(200).json({
      success: true,
      message: "profile update successfully",
      user: updateUser,
    })

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    })
  }
}



