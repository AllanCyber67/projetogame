import {chooseMove} from './ai.js';
self.onmessage=({data})=>{const {id,fen,mode}=data;try{self.postMessage({id,fen,move:chooseMove(fen,{depth:mode==='encounter'?3:3,maxNodes:mode==='encounter'?10000:22000,timeMs:260})});}catch{self.postMessage({id,fen,move:null});}};
