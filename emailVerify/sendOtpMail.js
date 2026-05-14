import nodemailer from 'nodemailer'
import 'dotenv/config'

const sendOTPMail = (otp,email) =>{
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.MAIL_USER,
        pass:process.env.MAIL_PASS
    }
});
const mailConfigurations = {

    // It should be a string of sender/server email
    from:process.env.MAIL_USER ,

    to: email,

    // Subject of Email
    subject: ' password reset otp',
    html:`<p>Your otp for password reset is :<b>${otp}</b></p>`

};
transporter.sendMail(mailConfigurations, function(error, info){
    if (error) {
        console.error('Failed to send OTP:', error.message || error);
        return;
    }
    console.log('otp Sent Successfully');
    console.log(info);
});
}
export default  sendOTPMail ;
