import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { initializeAuth } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
    apiKey: "AIzaSyCJhdZCs2L5Lpr2JecAGcbFB0wV-Hi3gew",
    authDomain: "edutrackingsystem.firebaseapp.com",
    databaseURL: "https://edutrackingsystem-default-rtdb.firebaseio.com",
    projectId: "edutrackingsystem",
    storageBucket: "edutrackingsystem.firebasestorage.app",
    messagingSenderId: "721771103145",
    appId: "1:721771103145:web:92b050fd8ef9b8b4d5fab8",
    measurementId: "G-GVMQGS83YX"
};

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const db = getFirestore(app);
export const storage = getStorage(app);


    export const auth = (() => {
    try {
       
        const { getReactNativePersistence } = require("firebase/auth/react-native");
        
        return initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
        });
    } catch (error) {
        
        const { getAuth } = require("firebase/auth");
        return getAuth(app);
    }
    })();