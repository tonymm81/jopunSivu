import express from 'express';
import path from 'path';
import nodemailer from "nodemailer";
const fetch = require("node-fetch");
import dotenv from "dotenv";


const app: express.Application = express();

dotenv.config();

const portti: number = Number(process.env.SitePort);

let isEnglish = false;
let sitekey = process.env.googleCaptchaSiteKeyV3;

app.set("view engine", "ejs");
app.use(express.static(path.resolve(__dirname, "public")));
app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/contact", async (req: express.Request, res: express.Response) => {

        //res.render("vahvistus", { isEnglish: isEnglish, viesti: "Sähköposti lähetetty onnistuneesti! The mail is sended!" });//delete this

    res.render("sendmail", { isEnglish, sitekey });

});

app.get("/", (req: express.Request, res: express.Response) => {

    res.render("index", { isEnglish, sitekey });

});

app.get("/set-language/:lang", (req: express.Request, res: express.Response) => {
    const lang = req.params.lang;
    isEnglish = lang === "en";
    res.redirect("/");
});

app.post("/send-email", async (req: express.Request, res: express.Response) => {
    const { name, email, message, "g-recaptcha-response": recaptchaResponse } = req.body;

    const secretKey = process.env.googleCaptchaServerkeyV3;

    if (!secretKey || !recaptchaResponse) {
        return res.render("vahvistus", {
            isEnglish: isEnglish,
            viesti: "reCAPTCHA vahvistus epäonnistui. Verification failed."
        });
    }
    try {
        const params = new URLSearchParams();

        params.append("secret", secretKey);
        params.append("response", recaptchaResponse);

        const response = await fetch(
            "https://www.google.com/recaptcha/api/siteverify",
            {
                method: "POST",
                body: params
            }
        );

        if (!response.ok) {
            throw new Error(`reCAPTCHA HTTP error: ${response.status}`);
        }

        const data = await response.json();

        console.log("reCAPTCHA score:", data.score);

        if (
            data.success !== true ||
            typeof data.score !== "number" ||
            data.score < 0.5 ||
            data.action !== "send_email"
        ) {
            return res.render("vahvistus", {
                isEnglish: isEnglish,
                viesti: "reCAPTCHA vahvistus epäonnistui. Verification failed."
            });
        }

        const transporter = nodemailer.createTransport({
            host: "smtp.gmail.com",
            port: 465,
            secure: true,
            auth: { user: process.env.Google_email, pass: process.env.Google_Password }
        });

        const mailOptions = {
            from: email, to: process.env.hotmailAccount,
            subject: `Yhteydenotto: ${name}`, text: ` viesti ${message} henkilöltä osoitteesta ${email}`
        };

        await transporter.sendMail(mailOptions);
        res.render("vahvistus", { isEnglish: isEnglish, viesti: "Sähköposti lähetetty onnistuneesti! The mail are send!" });
    } catch (error) {
        console.error("Virhe sähköpostin lähetyksessä:", error);
        res.render("vahvistus", { isEnglish: isEnglish, viesti: "Virhe sähköpostin lähetyksessä. There happend an error in sending a message" });
    }
});


app.listen(portti, () => {

    console.log(`Palvelin käynnistyi osoitteeseen http://localhost:${portti}`);

});