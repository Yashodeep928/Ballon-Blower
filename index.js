const fillButton = document.getElementById("fillButton")

const ballon = document.getElementById("ballon")

let ballonSize = 60;

fillButton.addEventListener("click",()=>{
    if(ballonSize < 200){
        ballonSize += 20
    }
    ballon.style.width = ballonSize + "px";
    ballon.style.height = ballonSize * 1.3 + "px"
})