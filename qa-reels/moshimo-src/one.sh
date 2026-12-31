v=$1;port=$2
python3 audio5.py $v && ffmpeg -y -loglevel error -i a_$v.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 b_$v.wav
python3 rs.py $port f 0 660 w_$v.mp4 $v | grep -E 'DONE|ERR'
ffmpeg -y -loglevel error -i w_$v.mp4 -i b_$v.wav -c:v libx264 -crf 19 -preset veryfast -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart moshimo_$v.mp4
ffmpeg -y -loglevel error -i moshimo_$v.mp4 -frames:v 1 -q:v 2 hyoushi_$v.jpg
echo "OK $v $(date +%T)"
